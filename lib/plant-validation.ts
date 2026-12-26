import { CARE_ACTIVITY_TYPES } from "./care"
import { z } from "./zod"

/** Topes de texto. También los usa la importación de backups (`lib/backup.ts`). */
export const MAX_NAME_LENGTH = 100
export const MAX_NOTES_LENGTH = 2000

/** Texto opcional: vacío o sólo espacios se guarda como null, no como "". */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Usá hasta ${max} caracteres`)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .default(null)

export const PlantSchema = z.object({
  name: z.string().trim().min(1, "Ponele un nombre a tu planta").max(MAX_NAME_LENGTH, `Usá hasta ${MAX_NAME_LENGTH} caracteres`),
  scientificName: optionalText(MAX_NAME_LENGTH),
  location: optionalText(MAX_NAME_LENGTH),
  notes: optionalText(MAX_NOTES_LENGTH),
})

export const CareActivitySchema = z.object({
  plantId: z.string().min(1),
  type: z.enum(CARE_ACTIVITY_TYPES),
  notes: optionalText(MAX_NOTES_LENGTH),
})

export const ThresholdsSchema = z
  .object({
    warningDays: z.coerce.number().int("Usá días enteros").min(1, "Usá al menos 1 día").max(365, "Usá como mucho 365 días"),
    dangerDays: z.coerce.number().int("Usá días enteros").min(1, "Usá al menos 1 día").max(365, "Usá como mucho 365 días"),
  })
  .refine((t) => t.dangerDays > t.warningDays, {
    message: "Peligro tiene que tener más días que Aviso",
    path: ["dangerDays"],
  })
