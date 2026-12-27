"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import {
  ArrowLeft,
  Droplet,
  Pill,
  FlowerIcon,
  SprayCanIcon as Spray,
  Leaf,
  MoveRight,
  Flower2,
  Pencil,
  Scissors,
  X,
  Loader2,
} from "lucide-react"

import { CareActivityDialog, ACTIVITIES_WITH_NOTES } from "@/components/care/care-activity-dialog"
import { PlantDoctor, type DiagnosisItem } from "@/components/doctor/plant-doctor"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { CARE_ACTIVITY_LABELS, CARE_ACTIVITY_TYPES, type CareActivityType } from "@/lib/care"
import { runAction } from "@/lib/run-action"

import { addCareActivity, removeCareActivity } from "../../actions"

// Los íconos son presentación de esta pantalla; las etiquetas salen del
// diccionario (`CARE_ACTIVITY_LABELS`), que es el único lugar donde se traducen.
const ICONS: Record<CareActivityType, React.ReactNode> = {
  watered: <Droplet className="h-5 w-5" />,
  medicated: <Pill className="h-5 w-5" />,
  fertilized: <FlowerIcon className="h-5 w-5" />,
  misted: <Spray className="h-5 w-5" />,
  wiped: <Leaf className="h-5 w-5" />,
  moved: <MoveRight className="h-5 w-5" />,
  repotted: <Flower2 className="h-5 w-5" />,
  pruned: <Scissors className="h-5 w-5" />,
}

const CARE_ACTIVITIES = CARE_ACTIVITY_TYPES.map((type) => ({ type, icon: ICONS[type], label: CARE_ACTIVITY_LABELS[type] }))

// `h-auto` + `whitespace-normal` pisan la altura fija y el `nowrap` del Button
// de shadcn: con las etiquetas en español ("Limpieza de hojas", "Cambio de
// lugar") el texto se salía del botón en la grilla de 4 columnas. Ahora pasa
// a una segunda línea. `h-full` (y no `h-auto`) para que todos los botones de
// una fila midan lo mismo, también los que van dentro del envoltorio del diálogo.
const activityButtonClass =
  "w-full h-full min-h-12 md:min-h-10 max-md:px-2.5 py-2 whitespace-normal text-left leading-tight text-black border-2 border-black justify-start hover:bg-primary/30 bg-neutral-100 dark:neutral-900 hover:text-primary-foreground neo-brutalist-shadow neo-press transition-all"

type Activity = { id: string; type: CareActivityType; notes: string | null; when: string }

/** Botón de un cuidado sin notas: se registra con un clic. El error lo muestra la pantalla, debajo de la grilla. */
function QuickActivityButton({
  plantId,
  activity,
  onError,
}: {
  plantId: string
  activity: (typeof CARE_ACTIVITIES)[number]
  onError: (error: string | null) => void
}) {
  const [pending, start] = useTransition()

  function register() {
    onError(null)
    start(async () => onError(await runAction(() => addCareActivity({ plantId, type: activity.type }))))
  }

  return (
    <Button
      onClick={register}
      disabled={pending}
      variant="outline"
      className={activityButtonClass}
    >
      {pending ? <Loader2 className="h-5 w-5 animate-spin" /> : activity.icon}
      <span className="md:ml-2 min-w-0">{activity.label}</span>
    </Button>
  )
}

export function PlantDetailView({
  plant,
  activities,
  diagnoses,
}: {
  plant: { id: string; name: string; location: string | null }
  activities: Activity[]
  /** null = la cuenta no tiene acceso a la IA. */
  diagnoses: DiagnosisItem[] | null
}) {
  const [activityToDelete, setActivityToDelete] = useState<string | null>(null)
  const [deleting, startDeleting] = useTransition()
  const [quickError, setQuickError] = useState<string | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const closeDeleteDialog = () => {
    setActivityToDelete(null)
    setDeleteError(null)
  }

  const confirmDelete = () => {
    const id = activityToDelete
    if (!id) return
    setDeleteError(null)
    startDeleting(async () => {
      const error = await runAction(() => removeCareActivity(plant.id, id))
      if (error) setDeleteError(error)
      else closeDeleteDialog()
    })
  }

  return (
    <main className="container mx-auto p-4 md:p-8">
      <div className="max-w-2xl mx-auto">
        <Link
          href="/"
          className="hidden md:inline-flex items-center mb-6 text-lg font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Volver a las plantas
        </Link>

        <div className="border-4 border-black bg-card dark:bg-card/10 mb-6 neo-brutalist-shadow">
          <div className="p-4 flex items-center gap-3 md:gap-4">
            <div className="size-12 md:size-16 shrink-0 flex items-center justify-center bg-black text-white text-2xl md:text-3xl font-bold">
              {plant.name.charAt(0).toUpperCase()}
            </div>

            <div className="min-w-0 flex-1">
              <h1 className="text-2xl max-[359px]:text-xl font-bold leading-tight [overflow-wrap:anywhere]">{plant.name}</h1>
              {plant.location && <p className="text-sm italic">{plant.location}</p>}
            </div>

            {/* En el celular va sólo el lápiz: con el texto, el botón pisaba el nombre. */}
            <Button
              asChild
              variant="outline"
              className="shrink-0 px-0 touch:min-w-11 max-md:w-11 md:px-4 border-2 border-black hover:bg-primary/30 bg-neutral-100 dark:neutral-900 hover:text-primary-foreground neo-brutalist-shadow neo-press transition-all text-black"
            >
              <Link href={`/plant/${plant.id}/edit`}>
                <Pencil aria-hidden className="md:hidden" />
                <span className="max-md:sr-only">Editar planta</span>
              </Link>
            </Button>
          </div>
        </div>

        <h2 className="mb-2 text-lg font-bold">Registrar un cuidado</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 pb-4">
          {CARE_ACTIVITIES.filter((a) => !ACTIVITIES_WITH_NOTES.includes(a.type)).map((activity) => (
            <QuickActivityButton key={activity.type} plantId={plant.id} activity={activity} onError={setQuickError} />
          ))}
          {CARE_ACTIVITIES.filter((a) => ACTIVITIES_WITH_NOTES.includes(a.type)).map((activity) => (
            <CareActivityDialog
              key={activity.type}
              plantId={plant.id}
              activityType={activity.type}
              trigger={
                <Button variant="outline" className={activityButtonClass}>
                  {activity.icon}
                  <span className="md:ml-2 min-w-0">{activity.label}</span>
                </Button>
              }
            />
          ))}
        </div>
        {quickError && (
          <p role="alert" className="pb-4 text-sm font-bold text-red-700 dark:text-red-300">
            {quickError}
          </p>
        )}

        {diagnoses && <PlantDoctor plantId={plant.id} diagnoses={diagnoses} />}

        <div className="border-4 border-black bg-card/20 neo-brutalist-shadow">
          <h2 className="p-4 text-xl font-bold border-b-2 border-black bg-primary text-primary-foreground">Historial de cuidados</h2>

          {activities.length === 0 ? (
            <div className="p-6 text-center text-muted-foreground"> - Todavía no hay cuidados registrados - </div>
          ) : (
            <div className="divide-y-2 divide-black">
              {activities.map((activity) => {
                const info = CARE_ACTIVITIES.find((a) => a.type === activity.type)
                return (
                  <div key={activity.id} className="py-3 pl-4 pr-2 md:p-4 flex items-center gap-3 group">
                    <span className="shrink-0">{info?.icon}</span>
                    {/* Las notas van debajo de la fecha en el celular y al costado desde `md`. */}
                    <div className="min-w-0 flex-1 md:flex md:items-center md:justify-between md:gap-4">
                      <div className="shrink-0">
                        <p className="font-medium">{info?.label}</p>
                        <p className="text-sm text-muted-foreground">{activity.when}</p>
                      </div>
                      {activity.notes && (
                        <div className="mt-1 min-w-0 md:mt-0">
                          <p className="text-sm font-semibold max-md:sr-only">Notas:</p>
                          <p className="text-sm md:text-muted-foreground [overflow-wrap:anywhere]">{activity.notes}</p>
                        </div>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setActivityToDelete(activity.id)}
                      className="shrink-0 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 touch:opacity-100 transition-opacity hover:bg-destructive hover:text-destructive-foreground"
                    >
                      <X className="h-4 w-4" />
                      <span className="sr-only">Borrar del historial</span>
                    </Button>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      <Dialog open={!!activityToDelete} onOpenChange={(open) => !open && closeDeleteDialog()}>
        <DialogContent className="border-4 border-black dark:border-white bg-background neo-brutalist-shadow sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Borrar del historial</DialogTitle>
            <DialogDescription className="text-base text-muted-foreground">
              ¿Seguro que querés borrar este cuidado? No se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          {deleteError && (
            <p role="alert" className="text-sm font-bold text-red-700 dark:text-red-300">
              {deleteError}
            </p>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={closeDeleteDialog}
              className="border-2 border-black hover:bg-neutral-300 bg-neutral-100 dark:bg-neutral-900 hover:text-primary-foreground neo-brutalist-shadow neo-press transition-all"
            >
              Cancelar
            </Button>
            <Button
              onClick={confirmDelete}
              disabled={deleting}
              className="border-2 border-black bg-destructive text-destructive-foreground hover:bg-destructive/90 neo-brutalist-shadow neo-press transition-all"
            >
              {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Borrar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  )
}
