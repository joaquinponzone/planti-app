/**
 * La URL que se manda a Vercel Analytics, sin query ni hash.
 *
 * El script manda la dirección completa, y en Planti la query lleva datos que
 * no tienen que salir de la app: el token de los enlaces de los emails
 * (`/reset-password?token=…`, que sirve para entrar a la cuenta) y emails
 * (`/verify-email?email=…`). Se saca todo y no una lista de parámetros: uno
 * nuevo queda cubierto sin que nadie se acuerde de sumarlo.
 */
export function withoutQuery(url: string): string {
  return url.split(/[?#]/, 1)[0]
}
