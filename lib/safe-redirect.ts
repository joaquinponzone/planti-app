/**
 * El destino al que volver después de loguearse.
 *
 * `from` lo pone `proxy.ts` al mandar a login, pero viaja en la query string y
 * lo puede escribir cualquiera: sin esta guarda, un link a
 * `/login?from=//evil.com` usaría nuestro login como trampolín a otro sitio.
 *
 * Decide el mismo parser que usa el navegador, no una lista de prefijos. Con
 * prefijos se escapaba `/<tab>/evil.com`: no empieza con `//`, pero el navegador
 * descarta las tabulaciones y los saltos de línea, y termina en `evil.com`.
 */
export const DEFAULT_FROM = "/"

/** Sólo para resolver rutas relativas; `.invalid` no existe nunca como dominio. */
const BASE = "http://planti.invalid"

export function safeFrom(from: unknown): string {
  if (typeof from !== "string" || !from.startsWith("/")) return DEFAULT_FROM

  let url: URL
  try {
    url = new URL(from, BASE)
  } catch {
    return DEFAULT_FROM
  }
  // El segundo chequeo es por `/.//evil.com`: es una ruta interna, pero ya
  // normalizada queda `//evil.com`, que sola vuelve a ser otro sitio.
  if (url.origin !== BASE || url.pathname.startsWith("//")) return DEFAULT_FROM
  return url.pathname + url.search + url.hash
}
