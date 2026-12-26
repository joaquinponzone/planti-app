import { unstable_rethrow } from "next/navigation"

/** Sirve para cualquier acción (guardar, borrar, entrar), así que no nombra ninguna. */
export const ACTION_FAILED = "Algo no salió bien. Revisá tu conexión y probá de nuevo."

/**
 * Llama a una Server Action y convierte una falla en un estado con `error`.
 *
 * Sin conexión (o si el servidor falla), la llamada tira un error. Dentro de una
 * transición o de un `<form action>`, React lo manda al `error.tsx` más cercano,
 * que en Planti reemplaza la pantalla entera: por un riego que no salió se
 * perdía la lista, o las notas a medio escribir. Acá se convierte en un mensaje
 * para mostrar en el lugar.
 *
 * `unstable_rethrow` deja pasar los `redirect()` y `notFound()` de Next, que
 * también viajan como errores: con la sesión vencida hay que ir al login.
 */
export async function settleAction<S>(action: () => Promise<S>): Promise<S | { error: string }> {
  try {
    return await action()
  } catch (error) {
    unstable_rethrow(error)
    console.error(error)
    return { error: ACTION_FAILED }
  }
}

/** Para un botón, donde sólo importa si falló: el mensaje de error, o null si salió bien. */
export async function runAction(action: () => Promise<{ error?: string } | void>): Promise<string | null> {
  return (await settleAction(action))?.error ?? null
}

export type SubmittedValues = Partial<Record<string, string>>

/**
 * Para un formulario (lo usa `useFormAction`): lo que corre al mandarlo.
 * Devuelve el estado de la acción más lo enviado en los campos de `keep`, que
 * se conserva también si la acción falla.
 */
export function rememberSubmitted<S extends { error?: string }>(
  action: (prev: S, formData: FormData) => Promise<S>,
  keep: readonly string[],
) {
  return async ([prev]: [S, SubmittedValues], formData: FormData): Promise<[S, SubmittedValues]> => {
    const submitted: SubmittedValues = {}
    for (const name of keep) {
      const value = formData.get(name)
      if (typeof value === "string") submitted[name] = value
    }
    return [(await settleAction(() => action(prev, formData))) as S, submitted]
  }
}
