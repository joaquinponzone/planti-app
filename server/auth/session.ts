import "server-only"

import { and, eq, lt, notExists } from "drizzle-orm"
import { cookies } from "next/headers"

import { db } from "@/server/db"
import { revokedSessions, users, type User } from "@/server/db/schema"

import { SESSION_COOKIE, SESSION_COOKIE_OPTIONS } from "./cookie"
import { SESSION_TTL_SECONDS, signSessionToken, verifySessionToken } from "./jwt"
import { hashToken } from "./tokens"

/**
 * Abre una sesión. Es el ÚNICO lugar donde nace una, así que las condiciones
 * para tenerla se chequean acá y no en cada camino que llega (login,
 * confirmar email, y mañana cualquier otro).
 */
export async function createSession(user: User): Promise<void> {
  if (!user.emailVerifiedAt) throw new Error("No se abre sesión sin email verificado.")
  const token = await signSessionToken({ sub: user.id, sv: user.sessionVersion })
  ;(await cookies()).set(SESSION_COOKIE, token, SESSION_COOKIE_OPTIONS)
}

/**
 * Cierra la sesión de este navegador, y sólo esa: las de otros dispositivos
 * siguen abiertas. Revoca el token además de borrar la cookie, para que una
 * copia no siga sirviendo. Si la base falla, tira: "Salir" no puede decir que
 * cerró una sesión que sigue viva.
 */
export async function destroySession(): Promise<void> {
  const store = await cookies()
  const token = store.get(SESSION_COOKIE)?.value

  // Sólo tokens nuestros: si no, cualquiera llenaría la tabla con basura.
  if (token && (await verifySessionToken(token))) {
    const now = Date.now()
    await db.delete(revokedSessions).where(lt(revokedSessions.expiresAt, new Date(now)))
    await db
      .insert(revokedSessions)
      // Desde ahora y no desde que se firmó: a lo sumo la fila dura de más.
      .values({ tokenHash: hashToken(token), expiresAt: new Date(now + SESSION_TTL_SECONDS * 1000) })
      .onConflictDoNothing()
  }
  store.delete(SESSION_COOKIE)
}

/** Cada cuánto se actualiza `lastSeenAt`: una escritura por usuario por hora, no por request. */
const LAST_SEEN_THROTTLE_MS = 60 * 60 * 1000

/**
 * El usuario de la cookie, o null. A diferencia del proxy, que sólo valida la
 * firma, esto confirma contra la base que la sesión siga vigente: la cuenta
 * existe, el email está verificado, no se cerró con "Salir" y `sessionVersion`
 * coincide (cambiar la contraseña revoca todos los tokens anteriores aunque no
 * hayan vencido).
 *
 * No borra la cookie inválida: en un Server Component no se puede escribir
 * cookies. No hace falta: `/login` no pasa por el proxy y valida con esta
 * misma función, así que una cookie revocada no genera un loop de redirects.
 */
export async function readSession(): Promise<User | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return null

  const claims = await verifySessionToken(token)
  if (!claims) return null

  const revoked = db.select().from(revokedSessions).where(eq(revokedSessions.tokenHash, hashToken(token)))
  const [user] = await db
    .select()
    .from(users)
    .where(and(eq(users.id, claims.sub), notExists(revoked)))
    .limit(1)
  if (!user || !user.emailVerifiedAt || user.sessionVersion !== claims.sv) return null

  if (Date.now() - (user.lastSeenAt?.getTime() ?? 0) > LAST_SEEN_THROTTLE_MS) {
    // Es un dato de conveniencia: si falla, la request sigue igual.
    await db
      .update(users)
      .set({ lastSeenAt: new Date() })
      .where(eq(users.id, user.id))
      .catch(() => {})
  }

  return user
}
