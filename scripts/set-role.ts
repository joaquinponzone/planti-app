/**
 * Hace admin a una cuenta, o la vuelve a usuario común.
 *
 *   bun scripts/set-role.ts <email> <admin|user>
 *
 * Es la única forma de cambiar un rol: desde la web nadie puede hacerse admin.
 *
 * Usa la misma base que la app (`server/db/url.ts`): para producción,
 * descomentar las variables de Turso en `.env` o pasarlas en la línea.
 */
import { createClient } from "@libsql/client"
import { eq } from "drizzle-orm"
import { drizzle } from "drizzle-orm/libsql"

import { normalizeEmail } from "@/lib/auth-validation"
import { USER_ROLES } from "@/lib/user-role"
import { users } from "@/server/db/schema"
import { databaseUrl } from "@/server/db/url"

async function main() {
  const [rawEmail, rawRole] = process.argv.slice(2)
  const role = USER_ROLES.find((r) => r === rawRole)
  if (!rawEmail || !role) {
    console.error(`Uso: bun scripts/set-role.ts <email> <${USER_ROLES.join("|")}>`)
    process.exit(1)
  }

  const url = databaseUrl()
  console.log(`Base: ${url.split("?")[0]}`)
  const client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN })
  try {
    const email = normalizeEmail(rawEmail)
    const updated = await drizzle(client).update(users).set({ role }).where(eq(users.email, email)).returning({ id: users.id })
    if (updated.length === 0) throw new Error(`No hay ninguna cuenta con ${email}. Tiene que registrarse antes.`)
    console.log(`✓ ${email} ahora es ${role}.`)
  } finally {
    client.close()
  }
}

main().catch((error) => {
  console.error(`✗ ${error instanceof Error ? error.message : error}`)
  process.exitCode = 1
})
