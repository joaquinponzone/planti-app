"use client"

import Link from "next/link"
import { useActionState } from "react"
import { MailCheck } from "lucide-react"

import { AuthCard, Field, FormMessage, SubmitButton } from "@/components/auth/auth-form"
import { maskEmail, PASSWORD_MIN_LENGTH } from "@/lib/auth-validation"

import { resendVerification, verifyEmail, type FormState } from "../actions"

export function VerifyEmailForm({ token, email }: { token?: string; email?: string }) {
  const [verifyState, verifyAction] = useActionState<FormState, FormData>(verifyEmail, {})
  const [resendState, resendAction] = useActionState<FormState, FormData>(resendVerification, {})

  if (token) {
    return (
      <AuthCard title="Elegí tu contraseña" subtitle="Con esto confirmás tu email y entrás.">
        <form action={verifyAction} className="space-y-6">
          <input type="hidden" name="token" value={token} />
          <FormMessage error={verifyState.error} />
          <Field
            label="Contraseña"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={PASSWORD_MIN_LENGTH}
            hint={`Al menos ${PASSWORD_MIN_LENGTH} caracteres.`}
            required
          />
          <SubmitButton>
            <MailCheck className="mr-2 h-6 w-6" />
            Confirmar y entrar
          </SubmitButton>
        </form>
        {verifyState.error && (
          <p className="mt-6 text-sm">
            ¿El enlace no sirve?{" "}
            <Link href="/register" className="font-bold underline underline-offset-4">
              Pedí uno nuevo
            </Link>
          </p>
        )}
      </AuthCard>
    )
  }

  return (
    <AuthCard
      title="Revisá tu email"
      subtitle={
        // Vale en los tres casos del registro (cuenta nueva, sin confirmar o ya
        // existente): en todos sale un email, aunque no siempre el mismo.
        email
          ? `Te mandamos un email a ${maskEmail(email)}. Seguí el enlace para continuar.`
          : "Te mandamos un email. Seguí el enlace para continuar."
      }
    >
      <p className="mb-6">Si no aparece en unos minutos, fijate en la carpeta de spam.</p>
      {email && (
        <form action={resendAction} className="space-y-3">
          <input type="hidden" name="email" value={email} />
          <FormMessage message={resendState.message} error={resendState.error} />
          <button type="submit" className="font-bold underline underline-offset-4">
            ¿No te llegó? Mandalo de nuevo
          </button>
        </form>
      )}
      <p className="mt-6 text-sm">
        <Link href="/login" className="underline underline-offset-4">
          Volver al inicio de sesión
        </Link>
      </p>
    </AuthCard>
  )
}
