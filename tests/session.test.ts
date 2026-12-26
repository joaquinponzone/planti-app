import { beforeEach, describe, expect, mock, test } from "bun:test"
import { eq } from "drizzle-orm"

import { hashToken } from "@/server/auth/tokens"
import { db } from "@/server/db"
import { revokedSessions } from "@/server/db/schema"

import { createUser, DAY } from "./helpers"

let cookie: string | undefined
mock.module("next/headers", () => ({
  cookies: async () => ({
    get: () => (cookie ? { value: cookie } : undefined),
    set: (_name: string, value: string) => void (cookie = value),
    delete: () => void (cookie = undefined),
  }),
}))

const { createSession, destroySession, readSession } = await import("@/server/auth/session")
const { signSessionToken } = await import("@/server/auth/jwt")

const revoked = (token: string) => db.$count(revokedSessions, eq(revokedSessions.tokenHash, hashToken(token)))

beforeEach(() => {
  cookie = undefined
})

describe("Salir", () => {
  test("una copia de la cookie deja de servir", async () => {
    const user = await createUser()
    await createSession(user)
    const copy = cookie!
    expect((await readSession())?.id).toBe(user.id)

    await destroySession()
    expect(cookie).toBeUndefined()
    cookie = copy
    expect(await readSession()).toBeNull()
  })

  test("no cierra la sesión de otro dispositivo", async () => {
    const user = await createUser()
    // El `iat` va en segundos: dos entradas en el mismo segundo darían el mismo token.
    const phone = await signSessionToken({ sub: user.id, sv: user.sessionVersion })
    await Bun.sleep(1100)
    await createSession(user)
    expect(cookie).not.toBe(phone)

    await destroySession()
    cookie = phone
    expect((await readSession())?.id).toBe(user.id)
  })

  test("una cookie inventada no se guarda, y salir sin sesión no falla", async () => {
    cookie = "basura"
    await destroySession()
    expect(await revoked("basura")).toBe(0)
    await destroySession()
  })

  test("al salir se borran las filas de tokens ya vencidos", async () => {
    await db.insert(revokedSessions).values({ tokenHash: hashToken("viejo"), expiresAt: new Date(Date.now() - DAY) })
    await createSession(await createUser())
    await destroySession()
    expect(await revoked("viejo")).toBe(0)
  })
})
