"use client"

import { useEffect, useRef, useState, useTransition } from "react"
import { Camera, ChevronDown, Loader2, Stethoscope } from "lucide-react"

import { diagnosePlant } from "@/app/(app)/actions"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  CONFIDENCE_LABELS,
  DIAGNOSIS_STATUS_LABELS,
  LIGHT_LEVEL_LABELS,
  LIGHT_LEVELS,
  MAX_DOCTOR_NOTES_LENGTH,
  type Diagnosis,
  type DiagnosisStatus,
  type LightLevel,
} from "@/lib/doctor"
import { settleAction } from "@/lib/run-action"
import { shrinkPhoto } from "@/lib/shrink-photo"

export type DiagnosisItem = { id: string; light: LightLevel | null; result: Diagnosis; when: string }

const STATUS_CLASSES: Record<DiagnosisStatus, string> = {
  healthy: "bg-green-300",
  attention: "bg-yellow-300",
  critical: "bg-red-300",
  unknown: "bg-neutral-200",
}

function TextList({ title, items, ordered = false }: { title: string; items: string[]; ordered?: boolean }) {
  if (items.length === 0) return null
  const List = ordered ? "ol" : "ul"
  return (
    <div>
      <h3 className="font-bold">{title}</h3>
      <List className={`mt-1 space-y-1 pl-5 ${ordered ? "list-decimal" : "list-disc"}`}>
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </List>
    </div>
  )
}

function DiagnosisCard({ item, open, onToggle }: { item: DiagnosisItem; open: boolean; onToggle: (open: boolean) => void }) {
  const { result } = item
  return (
    <details open={open} onToggle={(e) => onToggle(e.currentTarget.open)} className="group">
      <summary className="flex cursor-pointer list-none items-center gap-3 p-3 md:px-4 touch:min-h-11 [&::-webkit-details-marker]:hidden">
        <ChevronDown
          aria-hidden
          className="size-5 shrink-0 -rotate-90 transition-transform duration-200 group-open:rotate-0 motion-reduce:transition-none"
        />
        <span className={`border-2 border-black px-2 py-0.5 text-sm font-bold text-black ${STATUS_CLASSES[result.status]}`}>
          {DIAGNOSIS_STATUS_LABELS[result.status]}
        </span>
        <span className="ml-auto text-right text-sm text-muted-foreground">{item.when}</span>
      </summary>
      <div className="space-y-4 px-4 pb-4 text-sm leading-relaxed [overflow-wrap:anywhere]">
        <p className="text-base">{result.summary}</p>
        {result.problems.length > 0 && (
          <div>
            <h3 className="font-bold">Qué puede ser</h3>
            <ul className="mt-1 space-y-2">
              {result.problems.map((problem, i) => (
                <li key={i} className="border-l-4 border-black pl-3 dark:border-primary">
                  <p className="font-medium">
                    {problem.name} <span className="font-normal italic">· {CONFIDENCE_LABELS[problem.confidence]}</span>
                  </p>
                  <p className="text-muted-foreground">{problem.evidence}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
        <TextList title="Qué hacer ahora" items={result.actions} ordered />
        <TextList title="Qué mirar estos días" items={result.watchFor} />
        <TextList title="Qué se ve en la foto" items={result.observations} />
        {result.photoRequest && (
          <p>
            <strong>Otra foto que ayudaría:</strong> {result.photoRequest}
          </p>
        )}
        <p className="text-muted-foreground">
          {result.likelySpecies && <>Parece: {result.likelySpecies}. </>}
          {item.light && <>Luz: {LIGHT_LEVEL_LABELS[item.light].toLowerCase()}. </>}
          Lo escribió una IA y puede equivocarse.
        </p>
      </div>
    </details>
  )
}

export function PlantDoctor({ plantId, diagnoses }: { plantId: string; diagnoses: DiagnosisItem[] }) {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null)
  const [preparing, setPreparing] = useState(false)
  // Suele ser la misma que la vez anterior.
  const [light, setLight] = useState<LightLevel | null>(diagnoses[0]?.light ?? null)
  const [notes, setNotes] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()
  const fileInput = useRef<HTMLInputElement>(null)

  const photoUrl = photo?.url
  useEffect(() => {
    if (photoUrl) return () => URL.revokeObjectURL(photoUrl)
  }, [photoUrl])

  async function choosePhoto(file: File | undefined) {
    if (!file) return
    setError(null)
    setPreparing(true)
    try {
      const blob = await shrinkPhoto(file)
      setPhoto({ blob, url: URL.createObjectURL(blob) })
    } catch {
      setPhoto(null)
      setError("No pudimos abrir esa foto. Probá con otra, en JPG o PNG.")
    } finally {
      setPreparing(false)
    }
  }

  function analyze() {
    if (!photo) return
    setError(null)
    const formData = new FormData()
    formData.set("photo", photo.blob, "foto.jpg")
    if (light) formData.set("light", light)
    formData.set("notes", notes)
    start(async () => {
      const result: { error?: string; id?: string } = await settleAction(() => diagnosePlant(plantId, formData))
      if (result.error || !result.id) {
        setError(result.error ?? null) // el diálogo queda abierto, con la foto y lo escrito
        return
      }
      setOpenId(result.id)
      setPhoto(null)
      setNotes("")
      setDialogOpen(false)
    })
  }

  return (
    <section className="mb-6 border-4 border-black bg-card/20 neo-brutalist-shadow">
      <h2 className="border-b-2 border-black bg-primary p-4 text-xl font-bold text-primary-foreground">Planti Doctor</h2>
      <div className="p-4">
        <p className="mb-3 text-sm">Sacale una foto y te decimos cómo la vemos y qué podés hacer.</p>
        <Button
          onClick={() => setDialogOpen(true)}
          className="border-2 border-black neo-brutalist-shadow neo-press transition-all max-md:w-full"
        >
          <Stethoscope aria-hidden />
          Revisar con una foto
        </Button>
      </div>
      {diagnoses.length > 0 && (
        <div className="divide-y-2 divide-black border-t-2 border-black">
          {diagnoses.map((item) => (
            <DiagnosisCard
              key={item.id}
              item={item}
              open={openId === item.id}
              onToggle={(open) => setOpenId((current) => (open ? item.id : current === item.id ? null : current))}
            />
          ))}
        </div>
      )}

      {/* Mientras analiza no se cierra: el resultado aparece al terminar. */}
      <Dialog open={dialogOpen} onOpenChange={(open) => !pending && setDialogOpen(open)}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto border-4 border-black bg-background neo-brutalist-shadow max-md:top-4 max-md:translate-y-0 sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Revisar con una foto</DialogTitle>
            <DialogDescription>Que se vea la planta entera y con buena luz. Si hay algo raro, acercate.</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4">
            <div>
              <input
                ref={fileInput}
                type="file"
                accept="image/*"
                aria-label="Foto de la planta"
                className="sr-only"
                tabIndex={-1}
                onChange={(e) => {
                  void choosePhoto(e.target.files?.[0])
                  e.target.value = "" // para poder elegir de nuevo el mismo archivo
                }}
              />
              {photo && (
                // Es un `blob:` local: `next/image` no tiene nada para optimizar.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photo.url} alt="La foto que elegiste" className="mb-3 max-h-52 w-full border-2 border-black bg-black object-contain" />
              )}
              <Button
                variant="outline"
                onClick={() => fileInput.current?.click()}
                disabled={preparing || pending}
                className="w-full border-2 border-black bg-neutral-100 dark:bg-neutral-900"
              >
                {preparing ? <Loader2 aria-hidden className="animate-spin" /> : <Camera aria-hidden />}
                {photo ? "Cambiar la foto" : "Elegir una foto"}
              </Button>
            </div>

            <fieldset disabled={pending}>
              <legend className="mb-2 text-sm font-medium">¿Cuánta luz recibe? (opcional)</legend>
              <div className="grid grid-cols-3 gap-2">
                {LIGHT_LEVELS.map((level) => (
                  <Button
                    key={level}
                    variant="outline"
                    aria-pressed={light === level}
                    onClick={() => setLight(light === level ? null : level)}
                    className="h-full whitespace-normal border-2 border-black px-2 leading-tight aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                  >
                    {LIGHT_LEVEL_LABELS[level]}
                  </Button>
                ))}
              </div>
            </fieldset>

            <div>
              <Label htmlFor="doctor-notes">¿Notaste algo? (opcional)</Label>
              <Textarea
                id="doctor-notes"
                value={notes}
                maxLength={MAX_DOCTOR_NOTES_LENGTH}
                disabled={pending}
                placeholder="Por ejemplo: hace una semana que se le caen las hojas de abajo"
                onChange={(e) => setNotes(e.target.value)}
                className="mt-2 border-2 border-black bg-neutral-100 dark:bg-neutral-900"
              />
            </div>

            <p className="text-xs text-muted-foreground">
              La foto y los datos de esta planta se mandan a Anthropic para analizarlos. En Planti guardamos el resultado, no la foto.
            </p>
            {error && (
              <p role="alert" className="text-sm font-bold text-red-700 dark:text-red-300">
                {error}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDialogOpen(false)}
              disabled={pending}
              className="border-2 border-black bg-neutral-100 dark:bg-neutral-900 neo-brutalist-shadow"
            >
              Cancelar
            </Button>
            <Button onClick={analyze} disabled={!photo || preparing || pending} className="border-2 border-black neo-brutalist-shadow">
              {pending && <Loader2 aria-hidden className="animate-spin" />}
              {pending ? "Analizando…" : "Analizar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  )
}
