import Link from "next/link"
import { ArrowLeft } from "lucide-react"

import { requireAdmin } from "@/lib/dal"
import { daysAgo, formatDate, formatDaysAgo } from "@/lib/dates"
import { listUsers } from "@/server/admin/users"

import { UserList, type UserRow } from "./user-list"

export default async function AdminPage() {
  const admin = await requireAdmin()
  const now = new Date()

  // Las fechas viajan ya escritas: ver el comentario de `lib/dates.ts`.
  const users: UserRow[] = (await listUsers()).map((u) => ({
    id: u.id,
    email: u.email,
    isAdmin: u.role === "admin",
    verified: u.emailVerifiedAt !== null,
    plantCount: u.plantCount,
    lastSeen: u.lastSeenAt ? formatDaysAgo(daysAgo(u.lastSeenAt, now, admin.timezone)) : null,
    registeredOn: formatDate(u.createdAt, admin.timezone),
    aiAccessSince: u.aiAccessAt ? formatDate(u.aiAccessAt, admin.timezone) : null,
  }))

  return (
    <main className="container mx-auto p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <Link
          href="/"
          className="hidden md:inline-flex items-center mb-6 text-lg font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Volver a las plantas
        </Link>
        <h1 className="mb-4 text-3xl font-bold md:mb-6 md:border-b-4 md:border-black md:pb-2 md:dark:border-primary">Usuarios</h1>
        <UserList users={users} />
      </div>
    </main>
  )
}
