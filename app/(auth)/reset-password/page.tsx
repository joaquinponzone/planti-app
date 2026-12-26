import Link from "next/link"

import { AuthCard } from "@/components/auth/auth-form"
import { firstParam, type SearchParam } from "@/lib/search-params"

import { ResetPasswordForm } from "./reset-password-form"

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: SearchParam }> }) {
  const token = firstParam((await searchParams).token)

  if (!token) {
    return (
      <AuthCard title="Enlace inválido" subtitle="Este enlace está incompleto.">
        <Link href="/forgot-password" className="font-bold underline underline-offset-4">
          Pedí uno nuevo
        </Link>
      </AuthCard>
    )
  }

  return <ResetPasswordForm token={token} />
}
