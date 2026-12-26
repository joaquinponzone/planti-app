import { cookies } from "next/headers"
import Link from "next/link"
import { PlusCircle } from "lucide-react"

import { ArchivedPlants } from "@/components/archived-plants"
import PlantList, { type PlantCardData } from "@/components/plant-list"
import { COLLAPSED_LOCATIONS_COOKIE, parseCollapsedLocations } from "@/lib/collapsed-locations"
import { requireUser } from "@/lib/dal"
import { daysAgo } from "@/lib/dates"
import { listArchivedPlants, listPlants } from "@/server/plants/queries"

export default async function Home() {
  const user = await requireUser()
  const now = new Date()

  // Los días se calculan acá, una sola vez, y viajan como número: si los
  // calculara el componente, el render del servidor y la hidratación podrían
  // caer a ambos lados de la medianoche y no coincidir.
  const [active, archived] = await Promise.all([listPlants(user.id), listArchivedPlants(user.id)])
  const plants: PlantCardData[] = active.map((p) => ({
    id: p.id,
    name: p.name,
    location: p.location,
    needsCare: p.needsCare,
    daysSinceLastWatered: p.lastWateredAt ? daysAgo(p.lastWateredAt, now, user.timezone) : null,
  }))
  const collapsedLocations = parseCollapsedLocations((await cookies()).get(COLLAPSED_LOCATIONS_COOKIE)?.value)

  return (
    <main className="container mx-auto p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        {/*
          En el celular la marca está en la barra (`AppHeaderLead`) y "Agregar
          planta" en la fila de controles de la lista: acá queda sólo el título
          para lectores de pantalla, y las plantas empiezan más arriba.
        */}
        <header className="md:mb-8">
          <h1 className="sr-only md:not-sr-only md:text-5xl md:font-black md:tracking-tight md:border-b-4 md:border-black md:dark:border-primary md:pb-2 md:mb-2">Planti</h1>
          <div className="hidden md:flex justify-between items-center mb-6 gap-3">
            <p className="text-lg font-medium text-muted-foreground">¡Mantené vivas a tus plantas!</p>
            <Link
              href="/add-plant"
              className="flex items-center gap-2 bg-primary/30 dark:bg-primary dark:hover:bg-primary/90 text-primary-foreground font-bold py-2 px-4 border-2 border-black neo-brutalist-shadow transition-all neo-press w-fit"
            >
              <PlusCircle size={20} />
              <span>Agregar planta</span>
            </Link>
          </div>
        </header>

        <PlantList
          plants={plants}
          thresholds={{ warningDays: user.warningDays, dangerDays: user.dangerDays }}
          initialCollapsed={collapsedLocations}
        />
        {archived.length > 0 && <ArchivedPlants plants={archived} />}
      </div>
    </main>
  )
}
