"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { ChevronDown, Loader2 } from "lucide-react"

import { restorePlant } from "@/app/(app)/actions"
import { Button } from "@/components/ui/button"
import { runAction } from "@/lib/run-action"

type ArchivedPlant = { id: string; name: string; location: string | null }

function ArchivedPlantRow({ plant }: { plant: ArchivedPlant }) {
  const [pending, start] = useTransition()
  const [error, setError] = useState<string | null>(null)

  function restore() {
    setError(null)
    start(async () => setError(await runAction(() => restorePlant(plant.id))))
  }

  return (
    <li className="border-t-2 border-black p-3">
      <div className="flex items-center gap-3">
        <Link
          href={`/plant/${plant.id}`}
          className="flex min-w-0 flex-1 flex-col justify-center underline-offset-4 hover:underline touch:min-h-11"
        >
          <span className="font-bold [overflow-wrap:anywhere]">{plant.name}</span>
          {plant.location && <span className="text-sm text-muted-foreground [overflow-wrap:anywhere]">{plant.location}</span>}
        </Link>
        <Button
          onClick={restore}
          disabled={pending}
          variant="outline"
          className="shrink-0 border-2 border-black neo-brutalist-shadow neo-press transition-all"
        >
          {pending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Restaurar<span className="sr-only"> {plant.name}</span>
        </Button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm font-bold text-red-700 dark:text-red-300">
          {error}
        </p>
      )}
    </li>
  )
}

/**
 * Las plantas archivadas, plegadas al final de la lista. La app no archiva: las
 * que hay vienen de un backup, y sin esto quedaban en la cuenta sin verse.
 */
export function ArchivedPlants({ plants }: { plants: ArchivedPlant[] }) {
  return (
    <details className="group mt-8 border-2 border-black">
      <summary className="flex cursor-pointer list-none items-center gap-2 p-3 font-bold touch:min-h-11 [&::-webkit-details-marker]:hidden">
        <ChevronDown
          aria-hidden
          className="size-5 shrink-0 -rotate-90 transition-transform duration-200 group-open:rotate-0 motion-reduce:transition-none"
        />
        Archivadas ({plants.length})
      </summary>
      <ul>
        {plants.map((plant) => (
          <ArchivedPlantRow key={plant.id} plant={plant} />
        ))}
      </ul>
    </details>
  )
}
