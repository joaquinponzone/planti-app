import type React from "react"

import { AccountMenu } from "@/components/account-menu"
import { AdminLink } from "@/components/admin-link"
import { AppHeaderLead } from "@/components/app-header-lead"
import { ConfigPopover } from "@/components/config-popover"
import { ThemeToggle } from "@/components/theme-toggle"
import { requireUser } from "@/lib/dal"

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  // Valida la sesión contra la base al entrar. No alcanza como autorización
  // de los datos: el layout no se vuelve a ejecutar al navegar entre páginas,
  // así que cada página y cada Server Action llama a `requireUser()` por su cuenta.
  const user = await requireUser()

  return (
    <>
      <header className="border-b-4 border-black dark:border-primary md:border-b-0">
        <div className="container mx-auto flex items-center gap-2 px-4 py-2.5 md:pb-0 md:pt-4">
          <AppHeaderLead />
          {/* Más juntos en un celular de 320 px: un admin tiene cuatro botones, más "Volver". */}
          <div className="ml-auto flex gap-2 max-[359px]:gap-1.5">
            {user.role === "admin" && <AdminLink />}
            <ConfigPopover warningDays={user.warningDays} dangerDays={user.dangerDays} />
            <ThemeToggle />
            <AccountMenu email={user.email} />
          </div>
        </div>
      </header>
      {children}
    </>
  )
}
