/**
 * Vive fuera del esquema por lo mismo que `lib/care.ts`: lo usan también
 * componentes del cliente, y `server/db` no tiene que llegar al navegador.
 */
export const USER_ROLES = ["user", "admin"] as const
export type UserRole = (typeof USER_ROLES)[number]
