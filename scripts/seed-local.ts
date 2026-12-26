/**
 * Carga cuentas y plantas de prueba en la base local.
 *
 *   bun run db:seed
 *
 * Se puede correr de nuevo: la cuenta que ya existe se deja como está.
 *
 * Las contraseñas están a la vista, así que esto no puede llegar nunca a una
 * base real: la conexión es fija a `local.db` y, si el entorno apunta a otra,
 * corta antes de conectarse.
 */
import { createClient } from "@libsql/client"
import bcrypt from "bcryptjs"
import { drizzle } from "drizzle-orm/libsql"

import { careActivities, plants, users } from "@/server/db/schema"
import { databaseUrl, LOCAL_DATABASE_URL } from "@/server/db/url"

/** La misma para todas las cuentas de prueba. */
const PASSWORD = "planti-local"
const ADMIN_EMAIL = "admin@planti.test"

const DAY = 24 * 60 * 60 * 1000

/** `wateredDaysAgo` cubre los tres estados con los umbrales por defecto; null es nunca regada. */
type SeedPlant = { name: string; location: string | null; wateredDaysAgo: number | null }

const ADMIN_PLANTS: SeedPlant[] = [
  { name: "Monstera", location: "Living", wateredDaysAgo: 2 },
  { name: "Potus", location: "Living", wateredDaysAgo: 17 },
  { name: "Ficus", location: "Living", wateredDaysAgo: 41 },
  { name: "Albahaca", location: "Balcón", wateredDaysAgo: 1 },
  { name: "Lavanda", location: "Balcón", wateredDaysAgo: 20 },
  { name: "Sansevieria", location: null, wateredDaysAgo: null },
]

type SeedAccount = {
  email: string
  role?: "admin"
  registeredDaysAgo: number
  /** null = todavía no confirmó el email, así que nunca entró. */
  seenDaysAgo: number | null
  aiSinceDaysAgo?: number
  plants: SeedPlant[]
}

const ACCOUNTS: SeedAccount[] = [
  { email: ADMIN_EMAIL, role: "admin", registeredDaysAgo: 60, seenDaysAgo: 0, plants: ADMIN_PLANTS },
  { email: "con-ia@planti.test", registeredDaysAgo: 30, seenDaysAgo: 1, aiSinceDaysAgo: 5, plants: ADMIN_PLANTS.slice(0, 3) },
  { email: "sin-ia@planti.test", registeredDaysAgo: 20, seenDaysAgo: 12, plants: ADMIN_PLANTS.slice(3, 4) },
  { email: "sin-confirmar@planti.test", registeredDaysAgo: 2, seenDaysAgo: null, plants: [] },
]

async function main() {
  if (process.env.VERCEL || databaseUrl() !== LOCAL_DATABASE_URL) {
    throw new Error("El entorno no apunta a local.db. Estos datos son sólo para la base local: revisá TURSO_DATABASE_URL en `.env`.")
  }

  console.log(`Base: ${LOCAL_DATABASE_URL}`)
  const client = createClient({ url: LOCAL_DATABASE_URL })
  const db = drizzle(client)
  const now = Date.now()
  const ago = (days: number) => new Date(now - days * DAY)

  try {
    const passwordHash = await bcrypt.hash(PASSWORD, 10)

    for (const account of ACCOUNTS) {
      // Todo o nada: una cuenta a medias no se completaría al volver a correrlo.
      const created = await db.transaction(async (tx) => {
        const [user] = await tx
          .insert(users)
          .values({
            email: account.email,
            passwordHash,
            role: account.role,
            emailVerifiedAt: account.seenDaysAgo === null ? null : ago(account.registeredDaysAgo),
            lastSeenAt: account.seenDaysAgo === null ? null : ago(account.seenDaysAgo),
            aiAccessAt: account.aiSinceDaysAgo === undefined ? null : ago(account.aiSinceDaysAgo),
            createdAt: ago(account.registeredDaysAgo),
          })
          .onConflictDoNothing()
          .returning({ id: users.id })
        if (!user) return false

        for (const { name, location, wateredDaysAgo } of account.plants) {
          const [plant] = await tx.insert(plants).values({ userId: user.id, name, location }).returning({ id: plants.id })
          if (wateredDaysAgo !== null) {
            await tx.insert(careActivities).values({ plantId: plant.id, type: "watered", performedAt: ago(wateredDaysAgo) })
          }
        }
        return true
      })
      console.log(created ? `✓ ${account.email} (${account.plants.length} plantas)` : `· ${account.email} ya existía, no se tocó`)
    }

    console.log(`\nEntrá con ${ADMIN_EMAIL} y la contraseña ${PASSWORD}`)
  } finally {
    client.close()
  }
}

main().catch((error) => {
  console.error(`✗ ${error instanceof Error ? error.message : error}`)
  process.exitCode = 1
})
