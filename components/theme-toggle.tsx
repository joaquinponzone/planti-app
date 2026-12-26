"use client"

import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { useSyncExternalStore } from "react"

import { Button } from "@/components/ui/button"

const noopSubscribe = () => () => {}

export function ThemeToggle() {
  // false en el render del servidor (y en la hidratación), true en el cliente.
  // El tema recién se conoce en el navegador: renderizar el ícono antes
  // provocaría un mismatch de hidratación.
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  )
  const { setTheme, theme } = useTheme()

  if (!mounted) {
    // El hueco del botón, para que los de al lado no salten al hidratar.
    return <div aria-hidden className="size-9 touch:size-11" />
  }

  return (
    <Button
      variant="outline"
      size="icon"
      onClick={() => setTheme(theme === "light" ? "dark" : "light")}
      className="border-2 border-black neo-brutalist-shadow neo-press transition-all"
    >
      <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
      <Moon className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
      <span className="sr-only">Cambiar tema</span>
    </Button>
  )
}

