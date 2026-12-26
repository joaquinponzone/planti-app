import "server-only"

import { notFound, redirect } from "next/navigation"
import { cache } from "react"

import { readSession } from "@/server/auth/session"

/**
 * Data Access Layer: TODA lectura del usuario actual pasa por acá.
 *
 * El proxy es una primera barrera (redirige a quien no tiene cookie), pero
 * sólo valida la firma del JWT. La autorización de verdad es esta: cada Server
 * Action y cada página que lea datos tiene que llamar a `requireUser()`.
 *
 * `cache` hace que en una misma request la consulta a la base corra una vez,
 * aunque la llamen el layout, la página y varios componentes.
 */
export const getCurrentUser = cache(readSession)

export async function requireUser() {
  const user = await getCurrentUser()
  if (!user) redirect("/login")
  return user
}

/**
 * Para `/admin` y sus acciones. Quien no es admin ve la misma 404 que en una
 * dirección que no existe. El rol sale de la base y no del JWT: sacárselo a
 * alguien corre en el pedido siguiente, no cuando venza su sesión.
 */
export async function requireAdmin() {
  const user = await requireUser()
  if (user.role !== "admin") notFound()
  return user
}
