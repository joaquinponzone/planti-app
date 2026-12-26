"use client"

import Link from "next/link"
import { Download, LogOut, Upload, UserRound, UsersRound } from "lucide-react"

import { logout, type FormState } from "@/app/(auth)/actions"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useFormAction } from "@/lib/use-form-action"

const itemClass =
  "flex items-center text-black h-10 touch:h-11 px-4 font-bold text-sm border-2 border-black justify-between w-full hover:bg-primary/30 bg-neutral-100 neo-brutalist-shadow neo-press transition-all"

function LogoutForm() {
  // Si sale bien no vuelve: `logout` redirige al login.
  const [state, action] = useFormAction<FormState>(async () => {
    await logout()
    return {}
  }, {})

  return (
    <form action={action} className="mt-2">
      <button type="submit" className={itemClass}>
        Salir <LogOut className="h-4 w-4" />
      </button>
      {state.error && (
        <p role="alert" className="mt-3 border-2 border-black bg-white p-2 text-sm font-bold text-red-700">
          {state.error}
        </p>
      )}
    </form>
  )
}

/**
 * De cliente, más allá del estado: `PopoverTrigger asChild` necesita recibir el
 * botón ya armado. Desde un Server Component le llega como una referencia sin
 * resolver, Radix no la reconoce y en dev el servidor manda el HTML sin el botón.
 */
export function AccountMenu({ email, isAdmin }: { email: string; isAdmin: boolean }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          aria-label="Cuenta"
          className="border-2 border-black neo-brutalist-shadow neo-press transition-all"
        >
          <UserRound className="h-[1.2rem] w-[1.2rem]" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="mt-2 w-64 p-4 border-4 bg-card border-black neo-brutalist-shadow">
        <p className="text-xs text-muted-foreground">Sesión iniciada como</p>
        <p className="mb-4 truncate font-bold">{email}</p>
        <div className="flex flex-col gap-2">
          {/* <a> y no <Link>: es una descarga, no una navegación de la app. */}
          <a href="/api/export" download className={itemClass}>
            Exportar mis datos <Download className="h-4 w-4" />
          </a>
          <Link href="/import" className={itemClass}>
            Importar un backup <Upload className="h-4 w-4" />
          </Link>
          {/* Sólo esconde el enlace: quien protege la página es `requireAdmin()`. */}
          {isAdmin && (
            <Link href="/admin" className={itemClass}>
              Administrar usuarios <UsersRound className="h-4 w-4" />
            </Link>
          )}
          <LogoutForm />
        </div>
      </PopoverContent>
    </Popover>
  )
}
