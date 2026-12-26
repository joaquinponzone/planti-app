import { redirect } from "next/navigation"

import { getCurrentUser } from "@/lib/dal"
import { safeFrom } from "@/lib/safe-redirect"
import { firstParam, type SearchParam } from "@/lib/search-params"

import { LoginForm } from "./login-form"

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: SearchParam; reset?: SearchParam }>
}) {
  const params = await searchParams
  const from = safeFrom(firstParam(params.from))
  // Valida contra la base, no sólo la cookie: con una sesión revocada, mandar
  // a "/" haría que el layout la rechace y vuelva acá, en loop.
  if (await getCurrentUser()) redirect(from)

  return <LoginForm from={from} justReset={firstParam(params.reset) === "1"} />
}
