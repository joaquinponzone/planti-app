import { beforeEach, describe, expect, mock, test } from "bun:test"
import { eq } from "drizzle-orm"

import { NO_PASSWORD, verifyPassword } from "@/server/auth/password"
import { verifySessionToken } from "@/server/auth/jwt"
import { EMAIL_WINDOW_MS, MAX_EMAIL_REQUESTS_PER_IP, allowEmailRequest } from "@/server/auth/rate-limit"
import { db } from "@/server/db"
import { authTokens, emailRequests, users } from "@/server/db/schema"

import { createUser, emails } from "./helpers"

// Las Server Actions de verdad, con una cookie y un `after()` de mentira.
let cookie: string | undefined
let ip: string | undefined
mock.module("next/headers", () => ({
  headers: async () => new Headers(ip ? { "x-forwarded-for": ip } : {}),
  cookies: async () => ({
    get: () => (cookie ? { value: cookie } : undefined),
    set: (_name: string, value: string) => void (cookie = value),
    delete: () => void (cookie = undefined),
  }),
}))
const afterResponse: (() => unknown)[] = []
mock.module("next/server", () => ({ after: (task: () => unknown) => void afterResponse.push(task) }))
// Ver el comentario de `admin.test.ts`: bun carga la variante del navegador.
const serverNavigation = await import("next/dist/client/components/navigation.react-server")
mock.module("next/navigation", () => serverNavigation)

const { forgotPassword, login, register, resendVerification, verifyEmail } = await import("@/app/(auth)/actions")

const ATTACKER_PASSWORD = "clave-del-atacante"
const OWNER_PASSWORD = "clave-de-la-duena"

let counter = 0
const newEmail = () => `registro${++counter}-${Date.now()}@test.dev`

/** Manda el formulario y corre lo que quedó en `after()`. Devuelve el destino del redirect, o el error. */
async function submit(action: typeof login, fields: Record<string, string>) {
  const formData = new FormData()
  for (const [name, value] of Object.entries(fields)) formData.set(name, value)
  let outcome: string | undefined
  try {
    outcome = (await action({}, formData)).error
  } catch (error) {
    const digest = (error as { digest?: string }).digest
    if (!digest?.startsWith("NEXT_REDIRECT")) throw error
    outcome = digest.split(";")[2]
  }
  for (const task of afterResponse.splice(0)) await task()
  return outcome
}
async function findUser(email: string) {
  const [user] = await db.select().from(users).where(eq(users.email, email))
  return user
}
/** Para volver a pedir un enlace sin esperar los 60 s entre envíos. */
async function skipCooldown(email: string) {
  const { id } = await findUser(email)
  await db.update(authTokens).set({ sentAt: new Date(Date.now() - 2 * 60_000) }).where(eq(authTokens.userId, id))
}

beforeEach(() => {
  cookie = undefined
  ip = undefined
})

describe("la contraseña se elige al confirmar el email", () => {
  test("registro, enlace y contraseña: queda confirmada, con sesión, y se puede volver a entrar", async () => {
    const email = newEmail()
    expect(await submit(register, { email })).toStartWith("/verify-email")
    expect((await findUser(email)).passwordHash).toBe(NO_PASSWORD)

    expect(await submit(verifyEmail, { token: emails.lastToken(), password: OWNER_PASSWORD })).toBe("/")
    const user = await findUser(email)
    expect(user.emailVerifiedAt).toBeInstanceOf(Date)
    expect((await verifySessionToken(cookie!))?.sub).toBe(user.id)

    cookie = undefined
    expect(await submit(login, { email, password: OWNER_PASSWORD })).toBe("/")
    expect(cookie).toBeDefined()
  })

  // El atacante manda además una contraseña, como en el formulario viejo.
  for (const order of ["antes", "después"] as const) {
    test(`quien registra un email ajeno ${order} que su dueña no entra nunca`, async () => {
      const email = newEmail()
      const attacker = { email, password: ATTACKER_PASSWORD }
      await submit(register, order === "antes" ? attacker : { email })
      await skipCooldown(email)
      await submit(register, order === "antes" ? { email } : attacker)

      expect(await submit(login, attacker)).toBe("Email o contraseña incorrectos")
      await submit(verifyEmail, { token: emails.lastToken(), password: OWNER_PASSWORD })
      cookie = undefined

      expect(await submit(login, attacker)).toBe("Email o contraseña incorrectos")
      expect(cookie).toBeUndefined()
      expect(await submit(login, { email, password: OWNER_PASSWORD })).toBe("/")
    })
  }

  test("sin confirmar no entra ninguna contraseña, tampoco una vacía", async () => {
    const email = newEmail()
    await submit(register, { email })
    expect(await submit(login, { email, password: "cualquiera-123" })).toBe("Email o contraseña incorrectos")
    expect(await submit(login, { email, password: "" })).toBe("Escribí tu contraseña")
    expect(await verifyPassword("", NO_PASSWORD)).toBe(false)
    expect(cookie).toBeUndefined()
  })

  test("una cuenta sin confirmar del registro viejo pierde la contraseña que tenía", async () => {
    const old = await createUser({ verified: false, password: ATTACKER_PASSWORD })
    await submit(register, { email: old.email })
    await submit(verifyEmail, { token: emails.lastToken(), password: OWNER_PASSWORD })

    const { passwordHash } = await findUser(old.email)
    expect(await verifyPassword(ATTACKER_PASSWORD, passwordHash)).toBe(false)
    expect(await verifyPassword(OWNER_PASSWORD, passwordHash)).toBe(true)
  })

  test("una contraseña inválida no gasta el enlace", async () => {
    const email = newEmail()
    await submit(register, { email })
    const token = emails.lastToken()
    expect(await submit(verifyEmail, { token, password: "corta" })).toContain("al menos")
    expect((await findUser(email)).emailVerifiedAt).toBeNull()
    expect(await submit(verifyEmail, { token, password: OWNER_PASSWORD })).toBe("/")
  })
})

test("registrar un email ya confirmado responde igual y no toca la cuenta", async () => {
  const user = await createUser({ password: OWNER_PASSWORD })
  const sent = emails.count()
  expect(await submit(register, { email: user.email, password: ATTACKER_PASSWORD })).toStartWith("/verify-email")
  expect(emails.count()).toBe(sent + 1) // el aviso "ya tenés cuenta"
  expect(await findUser(user.email)).toEqual(user)
})

test("un enlace de confirmación no cambia la contraseña de una cuenta ya confirmada", async () => {
  const email = newEmail()
  await submit(register, { email })
  const token = emails.lastToken()
  // Confirmada a mano en la base, con el enlace todavía vigente.
  await db.update(users).set({ emailVerifiedAt: new Date() }).where(eq(users.email, email))
  expect(await submit(verifyEmail, { token, password: ATTACKER_PASSWORD })).toContain("El enlace venció")
  expect((await findUser(email)).passwordHash).toBe(NO_PASSWORD)
})

describe("límite de emails por IP", () => {
  const TOO_MANY = "Se pidieron demasiados emails"

  test("registros a direcciones distintas: pasado el tope no crea cuentas ni manda emails", async () => {
    ip = "3.3.3.1"
    const sent = emails.count()
    for (let i = 0; i < MAX_EMAIL_REQUESTS_PER_IP; i++) {
      expect(await submit(register, { email: newEmail() })).toStartWith("/verify-email")
    }
    const extra = newEmail()
    expect(await submit(register, { email: extra })).toContain(TOO_MANY)
    expect(emails.count()).toBe(sent + MAX_EMAIL_REQUESTS_PER_IP)
    expect(await findUser(extra)).toBeUndefined()

    ip = "3.3.3.2" // otra conexión no paga por ésta
    expect(await submit(register, { email: extra })).toStartWith("/verify-email")
  })

  test("los tres formularios comparten el tope, exista o no la cuenta", async () => {
    ip = "3.3.3.3"
    const { email } = await createUser()
    const actions = [register, resendVerification, forgotPassword]
    for (let i = 0; i < MAX_EMAIL_REQUESTS_PER_IP; i++) {
      await submit(actions[i % 3], { email: i % 2 ? email : newEmail() })
    }
    for (const action of actions) {
      expect(await submit(action, { email })).toContain(TOO_MANY)
      expect(await submit(action, { email: newEmail() })).toContain(TOO_MANY)
    }
  })

  test("pedidos simultáneos no pasan el tope", async () => {
    const allowed = await Promise.all(Array.from({ length: MAX_EMAIL_REQUESTS_PER_IP * 2 }, () => allowEmailRequest("3.3.3.4")))
    expect(allowed.filter(Boolean)).toHaveLength(MAX_EMAIL_REQUESTS_PER_IP)
  })

  test("al pasar la hora se libera, y las filas viejas se borran", async () => {
    for (let i = 0; i < MAX_EMAIL_REQUESTS_PER_IP; i++) await allowEmailRequest("3.3.3.5")
    expect(await allowEmailRequest("3.3.3.5")).toBe(false)
    await db
      .update(emailRequests)
      .set({ createdAt: new Date(Date.now() - EMAIL_WINDOW_MS - 1000) })
      .where(eq(emailRequests.ip, "3.3.3.5"))
    expect(await allowEmailRequest("3.3.3.5")).toBe(true)
    expect(await db.$count(emailRequests, eq(emailRequests.ip, "3.3.3.5"))).toBe(1)
  })
})
