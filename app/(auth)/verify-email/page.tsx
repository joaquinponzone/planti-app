import { firstParam, type SearchParam } from "@/lib/search-params"

import { VerifyEmailForm } from "./verify-email-form"

/**
 * Dos estados en la misma ruta:
 * - con `token` (viene del link del email): elegir la contraseña y confirmar;
 * - sin token (viene del registro): "revisá tu bandeja", con reenvío.
 */
export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: SearchParam; email?: SearchParam }>
}) {
  const { token, email } = await searchParams
  return <VerifyEmailForm token={firstParam(token)} email={firstParam(email)} />
}
