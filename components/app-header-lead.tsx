"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { ArrowLeft } from "lucide-react"

/** Adónde vuelve cada pantalla: la edición a su planta, el resto a la lista. */
function backHref(pathname: string) {
  return pathname.match(/^(\/plant\/[^/]+)\/edit$/)?.[1] ?? "/"
}

/**
 * Lo que va a la izquierda de la barra en el celular: la marca en la lista y
 * "Volver" en las demás pantallas. Comparte la fila con los botones en vez de
 * ocupar otra debajo.
 *
 * Desde `md` no se muestra: ahí cada página trae su título o su enlace.
 */
export function AppHeaderLead() {
  const pathname = usePathname()

  if (pathname === "/") {
    return (
      <p aria-hidden className="text-3xl font-black tracking-tight md:hidden">
        Planti
      </p>
    )
  }

  return (
    <Link href={backHref(pathname)} className="-ml-1 inline-flex min-h-11 items-center pl-1 pr-3 text-lg font-bold md:hidden">
      <ArrowLeft aria-hidden className="mr-2 size-5" />
      Volver
    </Link>
  )
}
