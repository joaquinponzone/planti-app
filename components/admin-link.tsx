"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { UsersRound } from "lucide-react"

import { Button } from "@/components/ui/button"

/**
 * El acceso a `/admin` en la barra. En el celular es un ícono como los de al
 * lado; desde `md`, donde sobra lugar, muestra también el texto.
 *
 * Sólo muestra el enlace: quien protege la página es `requireAdmin()`.
 */
export function AdminLink() {
  const isCurrent = usePathname() === "/admin"

  return (
    <nav aria-label="Administración">
      <Button
        asChild
        variant="outline"
        size="icon"
        // Siempre verde, para distinguirlo de los ajustes. La página actual se marca hundida.
        className="border-2 border-black bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground neo-brutalist-shadow neo-press transition-all md:w-auto md:px-3 md:font-bold aria-[current=page]:translate-x-1 aria-[current=page]:translate-y-1 aria-[current=page]:shadow-none"
      >
        <Link href="/admin" aria-current={isCurrent ? "page" : undefined}>
          <UsersRound aria-hidden className="h-[1.2rem] w-[1.2rem]" />
          <span className="sr-only md:not-sr-only">Usuarios</span>
        </Link>
      </Button>
    </nav>
  )
}
