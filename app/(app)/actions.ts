"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import { BackupError, planImportFromText } from "@/lib/backup"
import { requireUser } from "@/lib/dal"
import { applyImport, type ImportResult } from "@/server/backup/import"
import { db } from "@/server/db"
import { CareActivitySchema, DiagnosisRequestSchema, PlantSchema, ThresholdsSchema } from "@/lib/plant-validation"
import * as doctor from "@/server/doctor/diagnose"
import * as plants from "@/server/plants/mutations"

/**
 * Server Actions de la app. Cada una:
 * 1. pide el usuario con `requireUser()` (nunca confía en un id del cliente),
 * 2. valida la entrada con zod,
 * 3. delega en `server/plants/mutations`, que filtra por `userId`,
 * 4. revalida las páginas que muestran el dato.
 */

export type ActionState = { error?: string }

function plantFields(formData: FormData) {
  return PlantSchema.safeParse({
    name: formData.get("name"),
    scientificName: formData.get("scientificName"),
    location: formData.get("location"),
    notes: formData.get("notes"),
  })
}

export async function createPlant(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser()
  const parsed = plantFields(formData)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  await plants.createPlant(user.id, parsed.data)
  revalidatePath("/")
  redirect("/")
}

export async function updatePlant(plantId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser()
  const parsed = plantFields(formData)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  if (!(await plants.updatePlant(user.id, plantId, parsed.data))) return { error: "No encontramos esa planta" }
  revalidatePath("/")
  revalidatePath(`/plant/${plantId}`)
  redirect(`/plant/${plantId}`)
}

export async function deletePlant(plantId: string): Promise<void> {
  const user = await requireUser()
  await plants.deletePlant(user.id, plantId)
  revalidatePath("/")
}

export async function restorePlant(plantId: string): Promise<ActionState> {
  const user = await requireUser()
  if (typeof plantId !== "string" || !(await plants.restorePlant(user.id, plantId))) return { error: "No encontramos esa planta" }
  revalidatePath("/")
  return {}
}

export async function addCareActivity(input: { plantId: string; type: string; notes?: string | null }): Promise<ActionState> {
  const user = await requireUser()
  const parsed = CareActivitySchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const { plantId, type, notes } = parsed.data
  if (!(await plants.addCareActivity(user.id, plantId, type, notes))) return { error: "No encontramos esa planta" }
  revalidatePath("/")
  revalidatePath(`/plant/${plantId}`)
  return {}
}

export async function removeCareActivity(plantId: string, activityId: string): Promise<void> {
  const user = await requireUser()
  await plants.removeCareActivity(user.id, activityId)
  revalidatePath("/")
  revalidatePath(`/plant/${plantId}`)
}

/** Planti Doctor. El acceso se chequea acá: esconder el botón no alcanza (D-017). */
export async function diagnosePlant(plantId: string, formData: FormData): Promise<{ error?: string; id?: string }> {
  const user = await requireUser()
  if (!user.aiAccessAt) return { error: "Tu cuenta no tiene acceso al Planti Doctor." }

  const parsed = DiagnosisRequestSchema.safeParse({
    photo: formData.get("photo"),
    light: formData.get("light"),
    notes: formData.get("notes"),
  })
  if (typeof plantId !== "string") return { error: "No encontramos esa planta" }
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const photo = new Uint8Array(await parsed.data.photo.arrayBuffer())
  // Los primeros bytes de todo JPEG. El tipo que declara el pedido lo escribe quien lo manda.
  if (photo[0] !== 0xff || photo[1] !== 0xd8 || photo[2] !== 0xff) return { error: "No pudimos abrir esa foto. Probá con otra." }

  const result = await doctor.diagnosePlant(user, plantId, { ...parsed.data, photo })
  if ("id" in result) revalidatePath(`/plant/${plantId}`)
  return result
}

export async function updateThresholds(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser()
  const parsed = ThresholdsSchema.safeParse({
    warningDays: formData.get("warningDays"),
    dangerDays: formData.get("dangerDays"),
  })
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  await plants.updateThresholds(user.id, parsed.data.warningDays, parsed.data.dangerDays)
  revalidatePath("/")
  return {}
}

/**
 * Importa un backup. Recibe el TEXTO del archivo, no el plan que armó el
 * navegador para la vista previa: la conversión se vuelve a hacer acá, con
 * los mismos topes y validaciones. Lo que manda el cliente no se acepta tal cual.
 */
export async function importBackup(text: string): Promise<{ error?: string; result?: ImportResult }> {
  const user = await requireUser()
  if (typeof text !== "string") return { error: "No llegó ningún archivo." }

  let plan
  try {
    plan = planImportFromText(text)
  } catch (error) {
    if (error instanceof BackupError) return { error: error.message }
    throw error
  }

  const result = await applyImport(db, user.id, plan)
  revalidatePath("/")
  return { result }
}
