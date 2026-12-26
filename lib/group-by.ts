/**
 * Agrupa en un `Map`, en el orden en que aparece cada clave.
 *
 * Un `Map` y no un objeto porque las claves las escribe la persona (los
 * ambientes): en un objeto, "constructor" ya existe antes de agregar nada y
 * rompía la lista entera, y los nombres que son números ("1", "2") saltan al
 * principio.
 */
export function groupBy<T>(items: readonly T[], keyOf: (item: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>()
  for (const item of items) {
    const key = keyOf(item)
    const group = groups.get(key)
    if (group) group.push(item)
    else groups.set(key, [item])
  }
  return groups
}
