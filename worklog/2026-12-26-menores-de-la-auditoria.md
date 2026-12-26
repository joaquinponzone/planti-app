# Menores de la auditoría

2026-12-26 · rama `feat/backoffice`

Decisiones: [D-022](decisiones.md#d-022--salir-revoca-el-token-no-sólo-la-cookie), [D-023](decisiones.md#d-023--cabeceras-de-seguridad-fijas-con-csp-sin-nonce), [D-024](decisiones.md#d-024--las-archivadas-se-ven-y-se-restauran-pero-la-app-no-archiva)

## Por qué

Lo último que quedaba de la auditoría, después de
[los puntos 2 a 6](2026-12-26-arreglos-de-la-auditoria.md) y
[los formularios](2026-12-26-formularios-sin-conexion.md).

## Qué se hizo

- **Importar tiene los topes de los formularios** (`lib/backup.ts`). Un texto más largo se corta
  y se avisa en la vista previa. Un cuidado con fecha futura, o una rutina con una frecuencia
  imposible, se descarta y se avisa. Se tolera una hora, por relojes desajustados.
- **Las plantas archivadas se ven**, en "Archivadas" al final de la lista, y se pueden restaurar.
- **"Salir" revoca el token.** Antes sólo borraba la cookie y una copia servía 30 días. Tabla
  `revoked_sessions`, migración `0003`.
- **Parámetros repetidos** (`?email=a&email=b`) usan el primer valor en vez de dar error 500.
- **"Borrar" en el menú de una planta** se lee en modo oscuro (contraste de 1,74 a 9,2).
- **Cabeceras de seguridad** en `next.config.mjs`.
- **Dependencias:** `bun audit` pasó de 51 avisos a 1. Se re-resolvió el lockfile dentro de los
  mismos rangos, con versiones de al menos 3 días. `ws`, el que corría en producción, quedó
  corregido. Next, React, Drizzle y libSQL no cambiaron de versión.
- **CI** corre también el build.
- **Limpieza:** "regás" en la descripción y el manifest; fuera `ui/tabs`, `ui/card`, las fuentes
  Geist y `@radix-ui/react-tabs`.

## Cómo se verificó

- 11 tests nuevos (98 en total): topes y fechas de la importación, archivadas (también desde otra
  cuenta), revocación, parámetros repetidos y cabeceras.
- `lint`, `tsc` y `next build`, este último sin ninguna variable de entorno, como en CI.
- En el navegador, en una copia con otra base: menús, diálogos, ambientes plegables, importar,
  exportar y restaurar, sin bloqueos de la CSP, y con `next dev` también. Una copia del token
  entraba antes de "Salir" y después va al login.
- **No probado:** Vercel. Ahí hay que mirar que Analytics siga cargando con la CSP, y que el
  workflow de CI pase.

## Para producción

La migración `0003` corre sola en el deploy. En local, `bun run db:migrate`: sin ella no se puede
leer ninguna sesión.

## Pendiente

- El aviso que queda de `bun audit` es `esbuild`, a través de `drizzle-kit`: afecta a su servidor
  de desarrollo, que no se usa.
- La barra de Vercel en los previews no carga con esta CSP.
