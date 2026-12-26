import { unstable_rethrow } from "next/navigation"

export const ACTION_FAILED = "No pudimos hacer el cambio. Revisá tu conexión y probá de nuevo."

/**
 * Llama a una Server Action desde un botón y devuelve el mensaje de error, o
 * null si salió bien.
 *
 * Sin conexión (o si el servidor falla), la llamada tira un error. Dentro de una
 * transición, React lo manda al `error.tsx` más cercano, que en Planti reemplaza
 * la pantalla entera: por un riego que no salió se perdía la lista, o las notas
 * a medio escribir. Acá se convierte en un mensaje para mostrar en el lugar.
 *
 * `unstable_rethrow` deja pasar los `redirect()` y `notFound()` de Next, que
 * también viajan como errores: con la sesión vencida hay que ir al login.
 */
export async function runAction(action: () => Promise<{ error?: string } | void>): Promise<string | null> {
  try {
    return (await action())?.error ?? null
  } catch (error) {
    unstable_rethrow(error)
    console.error(error)
    return ACTION_FAILED
  }
}
