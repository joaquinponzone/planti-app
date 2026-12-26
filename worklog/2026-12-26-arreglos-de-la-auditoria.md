# Arreglos de la auditoría

2026-12-26 · rama `feat/backoffice`

Decisiones: [D-019](decisiones.md#d-019--tope-de-emails-por-ip-además-del-de-cada-cuenta), [D-020](decisiones.md#d-020--un-botón-que-falla-avisa-en-el-lugar)

## Por qué

La misma auditoría que encontró el acceso a cuentas ajenas
([entrada](2026-12-26-contrasena-al-confirmar.md)) dejó otros cinco problemas para cerrar
antes de salir a producción.

## Qué se hizo

- **El login podía mandar a otro sitio.** `/login?from=/%09/evil.com` pasaba el filtro: el
  navegador descarta la tabulación y queda `//evil.com`. `lib/safe-redirect.ts` ahora resuelve
  la URL con el mismo parser que el navegador, en vez de mirar cómo empieza.
- **Los tokens y emails de la URL iban a Vercel Analytics.** El script manda la dirección
  completa, incluido `/reset-password?token=…`. `components/analytics.tsx` le saca la query y
  el hash antes de mandarla.
- **Se podían pedir emails sin límite.** 10 por hora y por IP, sumando registro, reenvío y
  recuperar contraseña (`allowEmailRequest`). Tabla `email_requests`, migración `0002`.
- **Regar sin conexión reemplazaba toda la pantalla por "Algo salió mal".** `lib/run-action.ts`
  convierte esa falla en un mensaje. Lo usan regar, los demás cuidados, borrar del historial y
  borrar una planta. Las notas a medio escribir quedan en el diálogo, y al regar desde la lista
  ahora también se ve el error que devuelve el servidor.
- **Un ambiente llamado `constructor` rompía la lista (error 500).** Se agrupaba en un objeto,
  donde esa clave ya existe. Ahora es un `Map` (`lib/group-by.ts`).

## Cómo se verificó

- 13 tests nuevos (83 en total): destinos que intentan salir del sitio, URLs de Analytics, el
  tope por IP (también con pedidos simultáneos y al pasar la hora), los errores de una acción
  y los nombres de ambiente.
- `lint`, `tsc` y `next build`.
- `next start` en una copia con otra base, en el navegador: el login con el enlace malicioso
  termina en la lista, el pedido 11 de email se rechaza, y con la red cortada regar, podar,
  fertilizar con notas y borrar avisan en el lugar y salen al reintentar. Con la sesión
  revocada, regar sigue mandando al login.
- **No probado:** Vercel, Turso y Resend reales, ni lo que recibe Analytics en producción (en
  local se comprobó el filtro y que se registra antes de la primera visita).

## Para producción

La migración `0002` corre sola en el deploy. En local, `bun run db:migrate`.

## Pendiente

- ~~Los formularios (planta, alertas, login), la importación y `/admin` todavía muestran la
  pantalla de error si se corta la conexión.~~ Hecho:
  [entrada](2026-12-26-formularios-sin-conexion.md).
