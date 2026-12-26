import "server-only"

import { and, count, desc, eq, isNull } from "drizzle-orm"

import { db } from "@/server/db"
import { plants, users } from "@/server/db/schema"

/**
 * Lo único del servidor que mira cuentas ajenas. Quien llame tiene que haber
 * pasado por `requireAdmin()`.
 *
 * Las columnas se eligen una por una: el hash de la contraseña no sale nunca, y
 * de las plantas sólo sale cuántas son, no sus nombres ni sus notas.
 */
export async function listUsers() {
  return db
    .select({
      id: users.id,
      email: users.email,
      role: users.role,
      emailVerifiedAt: users.emailVerifiedAt,
      lastSeenAt: users.lastSeenAt,
      createdAt: users.createdAt,
      aiAccessAt: users.aiAccessAt,
      plantCount: count(plants.id),
    })
    .from(users)
    .leftJoin(plants, and(eq(plants.userId, users.id), isNull(plants.archivedAt)))
    .groupBy(users.id)
    .orderBy(desc(users.createdAt))
}

/** Da o quita el acceso a la IA. Devuelve false si la cuenta no existe. */
export async function setAiAccess(userId: string, granted: boolean): Promise<boolean> {
  const [user] = await db.select({ aiAccessAt: users.aiAccessAt }).from(users).where(eq(users.id, userId)).limit(1)
  if (!user) return false

  // Dárselo a quien ya lo tiene no cambia desde cuándo lo tiene.
  if (granted !== (user.aiAccessAt !== null)) {
    await db
      .update(users)
      .set({ aiAccessAt: granted ? new Date() : null })
      .where(eq(users.id, userId))
  }
  return true
}
