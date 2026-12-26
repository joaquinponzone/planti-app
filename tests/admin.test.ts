import { afterEach, describe, expect, mock, test } from "bun:test"
import { eq } from "drizzle-orm"

import { signSessionToken } from "@/server/auth/jwt"
import { db } from "@/server/db"
import { plants, users } from "@/server/db/schema"

import { createUser, DAY } from "./helpers"

// La sesión de verdad, con una cookie de mentira: así el test recorre lo mismo
// que un pedido (JWT, base, rol) y no una función aislada.
let cookie: string | undefined
mock.module("next/headers", () => ({
  cookies: async () => ({ get: () => (cookie ? { value: cookie } : undefined) }),
}))
// Next elige esta variante para el servidor; bun, que no lo sabe, carga la del
// navegador y falla. Los `notFound()` y `redirect()` son los reales.
const serverNavigation = await import("next/dist/client/components/navigation.react-server")
mock.module("next/navigation", () => serverNavigation)

const { requireAdmin } = await import("@/lib/dal")
const { setAiAccess: setAiAccessAction } = await import("@/app/(app)/admin/actions")
const { listUsers, setAiAccess } = await import("@/server/admin/users")

type User = Awaited<ReturnType<typeof createUser>>
async function signIn(user: User) {
  cookie = await signSessionToken({ sub: user.id, sv: user.sessionVersion })
}
async function createAdmin() {
  const user = await createUser()
  await db.update(users).set({ role: "admin" }).where(eq(users.id, user.id))
  return user
}
async function aiAccessAt(id: string) {
  const [user] = await db.select().from(users).where(eq(users.id, id))
  return user.aiAccessAt
}
/** `notFound()` y `redirect()` de Next cortan tirando un error con `digest`. */
async function digestOf(run: () => Promise<unknown>) {
  try {
    await run()
  } catch (error) {
    return String((error as { digest?: string }).digest)
  }
  return null
}

afterEach(() => {
  cookie = undefined
})

describe("quién entra al backoffice", () => {
  test("una cuenta nueva no es admin ni tiene IA", async () => {
    const user = await createUser()
    expect(user.role).toBe("user")
    expect(user.aiAccessAt).toBeNull()
  })

  test("sin sesión va al login, un usuario común ve una 404 y un admin pasa", async () => {
    expect(await digestOf(requireAdmin)).toContain("/login")

    await signIn(await createUser())
    expect(await digestOf(requireAdmin)).toContain("404")

    const admin = await createAdmin()
    await signIn(admin)
    expect((await requireAdmin()).id).toBe(admin.id)
  })

  test("sacar el rol corre en el pedido siguiente, con la misma sesión", async () => {
    const admin = await createAdmin()
    await signIn(admin)
    expect(await digestOf(requireAdmin)).toBeNull()
    await db.update(users).set({ role: "user" }).where(eq(users.id, admin.id))
    expect(await digestOf(requireAdmin)).toContain("404")
  })

  test("un usuario común no puede darse acceso llamando a la acción", async () => {
    const user = await createUser()
    await signIn(user)
    expect(await digestOf(() => setAiAccessAction({ userId: user.id, granted: true }))).toContain("404")
    expect(await aiAccessAt(user.id)).toBeNull()
  })
})

describe("acceso a la IA", () => {
  test("se da y se quita sólo a esa cuenta", async () => {
    const [user, other] = [await createUser(), await createUser()]
    expect(await setAiAccess(user.id, true)).toBe(true)
    expect(await aiAccessAt(user.id)).toBeInstanceOf(Date)
    expect(await aiAccessAt(other.id)).toBeNull()

    expect(await setAiAccess(user.id, false)).toBe(true)
    expect(await aiAccessAt(user.id)).toBeNull()
  })

  test("darlo dos veces conserva la fecha original", async () => {
    const user = await createUser()
    const since = new Date(Date.now() - 10 * DAY)
    await db.update(users).set({ aiAccessAt: since }).where(eq(users.id, user.id))
    await setAiAccess(user.id, true)
    expect(await aiAccessAt(user.id)).toEqual(since)
  })

  test("una cuenta que no existe se informa, no se crea", async () => {
    expect(await setAiAccess(crypto.randomUUID(), true)).toBe(false)
  })
})

describe("lista de usuarios", () => {
  test("cuenta las plantas activas de cada cuenta, también si no tiene ninguna", async () => {
    const [owner, empty] = [await createUser(), await createUser()]
    await db.insert(plants).values([
      { userId: owner.id, name: "Potus" },
      { userId: owner.id, name: "Ficus" },
      { userId: owner.id, name: "Archivada", archivedAt: new Date() },
    ])
    const list = await listUsers()
    expect(list.find((u) => u.id === owner.id)?.plantCount).toBe(2)
    expect(list.find((u) => u.id === empty.id)?.plantCount).toBe(0)
  })

  test("no trae la contraseña ni el contenido de las plantas", async () => {
    const owner = await createUser()
    await db.insert(plants).values({ userId: owner.id, name: "Nombre privado", notes: "Nota privada" })
    const json = JSON.stringify(await listUsers())
    expect(json).not.toContain("passwordHash")
    expect(json).not.toContain(owner.passwordHash)
    expect(json).not.toContain("Nombre privado")
    expect(json).not.toContain("Nota privada")
  })
})
