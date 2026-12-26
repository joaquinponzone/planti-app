"use client"

import { useState, useTransition } from "react"
import { Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { runAction } from "@/lib/run-action"
import { cn } from "@/lib/utils"

import { setAiAccess } from "./actions"

export type UserRow = {
  id: string
  email: string
  isAdmin: boolean
  verified: boolean
  plantCount: number
  lastSeen: string | null
  registeredOn: string
  aiAccessSince: string | null
}

const FILTERS = [
  { id: "all", label: "Todos", matches: () => true },
  { id: "with-ai", label: "Con IA", matches: (u: UserRow) => u.aiAccessSince !== null },
  { id: "without-ai", label: "Sin IA", matches: (u: UserRow) => u.aiAccessSince === null },
] as const

const tagClass = "whitespace-nowrap border-2 border-black px-1.5 py-0.5 text-xs font-bold text-black"

function UserItem({ user }: { user: UserRow }) {
  const [pending, start] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const hasAccess = user.aiAccessSince !== null

  const toggle = () => {
    setError(null)
    start(async () => setError(await runAction(() => setAiAccess({ userId: user.id, granted: !hasAccess }))))
  }

  return (
    <li className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="font-bold [overflow-wrap:anywhere]">{user.email}</p>
          {user.isAdmin && <span className={cn(tagClass, "bg-white")}>Admin</span>}
          {!user.verified && <span className={cn(tagClass, "bg-yellow-200")}>Email sin confirmar</span>}
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          {user.plantCount === 1 ? "1 planta" : `${user.plantCount} plantas`}
          {" · "}
          {user.lastSeen ? `Última visita: ${user.lastSeen}` : "Todavía no entró"}
          {" · "}
          {`Se registró el ${user.registeredOn}`}
        </p>
        {user.aiAccessSince && <p className="mt-1 text-sm font-medium">Usa la IA desde el {user.aiAccessSince}</p>}
        {error && (
          <p role="alert" className="mt-1 text-sm font-bold text-red-700 dark:text-red-300">
            {error}
          </p>
        )}
      </div>
      <Button
        variant="outline"
        onClick={toggle}
        disabled={pending}
        aria-label={`${hasAccess ? "Quitar" : "Dar"} acceso a la IA a ${user.email}`}
        className={cn(
          "w-full shrink-0 border-2 border-black font-bold text-black neo-brutalist-shadow neo-press transition-all hover:text-black sm:w-40",
          hasAccess ? "bg-neutral-100 hover:bg-neutral-100" : "bg-primary hover:bg-primary",
        )}
      >
        {pending && <Loader2 aria-hidden className="animate-spin" />}
        {hasAccess ? "Quitar IA" : "Dar acceso a IA"}
      </Button>
    </li>
  )
}

/**
 * Se busca y se filtra acá, sin pasar por la URL como en la lista de plantas:
 * lo que se escribe son emails de otras personas, y en la URL quedarían en el
 * historial, en los logs y en Vercel Analytics.
 */
export function UserList({ users }: { users: UserRow[] }) {
  const [query, setQuery] = useState("")
  const [filterId, setFilterId] = useState<(typeof FILTERS)[number]["id"]>("all")

  const found = users.filter((u) => u.email.includes(query.trim().toLowerCase()))
  const visible = found.filter(FILTERS.find((f) => f.id === filterId)!.matches)

  return (
    <>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <Input
          type="search"
          aria-label="Buscar por email"
          placeholder="Buscar por email"
          autoCapitalize="none"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="h-10 rounded-none border-2 border-black bg-white dark:bg-neutral-800 sm:flex-1"
        />
        <div role="group" aria-label="Filtrar por acceso a la IA" className="grid grid-cols-3 gap-2 sm:flex sm:gap-3">
          {FILTERS.map((filter) => {
            const active = filter.id === filterId
            return (
              <button
                key={filter.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilterId(filter.id)}
                className={cn(
                  "flex items-center justify-center gap-1.5 whitespace-nowrap border-2 border-black px-3 py-1.5 text-sm font-bold transition-all touch:min-h-11",
                  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black dark:focus-visible:outline-white",
                  active
                    ? "translate-x-1 translate-y-1 bg-primary text-black shadow-none"
                    : "bg-white neo-brutalist-shadow neo-press dark:bg-neutral-800",
                )}
              >
                {filter.label}
                <span className="font-mono text-xs tabular-nums">{found.filter(filter.matches).length}</span>
              </button>
            )
          })}
        </div>
      </div>

      {visible.length > 0 ? (
        <ul className="divide-y-2 divide-black border-4 border-black bg-white neo-brutalist-shadow dark:bg-neutral-800">
          {visible.map((user) => (
            <UserItem key={user.id} user={user} />
          ))}
        </ul>
      ) : (
        <p className="border-4 border-black bg-white p-6 neo-brutalist-shadow dark:bg-neutral-800">
          {found.length === 0 ? "Ningún email coincide con esa búsqueda." : "No hay cuentas en este grupo."}
        </p>
      )}
    </>
  )
}
