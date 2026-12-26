/** Lo que Next entrega de verdad en `searchParams`: repetido en la URL, un parámetro llega como lista. */
export type SearchParam = string | string[] | undefined

/** El primer valor de un parámetro. `?email=a&email=b` no tiene que romper la página. */
export function firstParam(value: SearchParam): string | undefined {
  return Array.isArray(value) ? value[0] : value
}
