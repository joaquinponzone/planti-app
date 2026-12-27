/**
 * Planti Doctor: lo que comparten el servidor y la pantalla. Fuera del esquema
 * por lo mismo que `lib/care.ts`.
 */

export const DIAGNOSIS_STATUSES = ["healthy", "attention", "critical", "unknown"] as const
export type DiagnosisStatus = (typeof DIAGNOSIS_STATUSES)[number]

export const DIAGNOSIS_STATUS_LABELS: Record<DiagnosisStatus, string> = {
  healthy: "Sana",
  attention: "Necesita atención",
  critical: "Urgente",
  unknown: "No alcanza para saber",
}

export const CONFIDENCES = ["low", "medium", "high"] as const
export type Confidence = (typeof CONFIDENCES)[number]

export const CONFIDENCE_LABELS: Record<Confidence, string> = {
  low: "Poco probable",
  medium: "Probable",
  high: "Muy probable",
}

/** La foto sola no alcanza para distinguir problemas de luz, por eso se pregunta. */
export const LIGHT_LEVELS = ["low", "indirect", "direct"] as const
export type LightLevel = (typeof LIGHT_LEVELS)[number]

export const LIGHT_LEVEL_LABELS: Record<LightLevel, string> = {
  low: "Poca luz",
  indirect: "Luz indirecta",
  direct: "Sol directo",
}

/** Lo que devuelve el modelo y se guarda. Los textos vienen en español; las claves, en inglés. */
export type Diagnosis = {
  photoUsable: boolean
  status: DiagnosisStatus
  likelySpecies: string
  summary: string
  observations: string[]
  problems: { name: string; confidence: Confidence; evidence: string }[]
  actions: string[]
  watchFor: string[]
  photoRequest: string
}

/** Una Server Action acepta 1 MB por pedido, contando los otros campos. El navegador achica la foto hasta acá. */
export const MAX_PHOTO_BYTES = 900_000
export const MAX_DOCTOR_NOTES_LENGTH = 500
