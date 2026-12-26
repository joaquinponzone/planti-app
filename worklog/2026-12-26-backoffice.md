# Backoffice: usuarios y acceso a la IA

2026-12-26 · rama `feat/backoffice`

Decisión: [D-017](decisiones.md#d-017--la-ia-es-una-beta-cerrada-el-registro-sigue-abierto)

## Por qué

No había forma de ver quién usa Planti sin entrar a la base. Y las funciones de IA que
vienen van a ser una beta cerrada: hace falta dar el acceso persona por persona.

## Qué se hizo

- **Base:** `users.role` (`user` o `admin`) y `users.ai_access_at`, en la migración `0001`.
  Son dos `ADD COLUMN`: no recrea la tabla y las cuentas que ya están quedan como usuarios
  comunes, sin IA.
- **Permisos:** `requireAdmin()` en `lib/dal.ts`. Quien no es admin ve una 404. Lo llaman la
  página y la acción, cada una por su cuenta.
- **Pantalla:** `/admin`, con enlace en el menú de la cuenta sólo para admins. Email, si lo
  confirmó, cantidad de plantas activas, última visita, fecha de registro y acceso a la IA.
  Se busca por email y se filtra por Con IA o Sin IA.
- **Script:** `bun scripts/set-role.ts <email> <admin|user>`.

## Cómo se verificó

- 9 tests nuevos (62 en total): sin sesión va al login, un usuario común recibe 404 en la
  página y en la acción, sacar el rol corre en el pedido siguiente, y la lista no trae la
  contraseña ni el contenido de las plantas. Sacando el chequeo de la acción, un test falla.
- `lint`, `tsc` y `next build`.
- `next start` con una base temporal y usuarios inventados, en Chromium a 375 y 1100 px:
  dar y quitar acceso, filtros, búsqueda, un email larguísimo y tema oscuro.
- **No probado:** Vercel, Turso, un celular real, ni la lista con cientos de cuentas (se
  cargan todas juntas; si crece mucho, hay que paginar).

## Para producción

La migración corre sola en el deploy. Después, una sola vez, con las variables de Turso:
`bun scripts/set-role.ts <tu email> admin`. Hasta entonces nadie puede entrar a `/admin`.

## Pendiente

- Dar acceso todavía no cambia nada para la persona: no hay ninguna función de IA, ni se le
  avisa por email.
- Registro de consumo y tope por usuario: van con la primera función de IA (paso 8).
