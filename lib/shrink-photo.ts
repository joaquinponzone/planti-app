import { MAX_PHOTO_BYTES } from "./doctor"

/** Más no le suma al modelo y encarece cada análisis. */
const MAX_SIDE = 1500

/**
 * Achica la foto en el navegador y la pasa a JPEG. Además de pesar menos, al
 * redibujarla se pierden los metadatos: la ubicación donde se sacó no sale del
 * dispositivo. Tira si el navegador no sabe abrir el archivo.
 */
export async function shrinkPhoto(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement("canvas")
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()

  for (const quality of [0.85, 0.7, 0.5]) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality))
    if (blob && blob.size <= MAX_PHOTO_BYTES) return blob
  }
  throw new Error("La foto no entra en el límite")
}
