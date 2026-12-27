# Planti Doctor: revisar una planta con una foto

2026-12-26 · rama `feat/planti-doctor`

Decisión: [D-025](decisiones.md#d-025--planti-doctor-sonnet-56-directo-a-anthropic-sin-guardar-la-foto)

## Por qué

Saber qué le pasa a una planta y qué hacer, sin salir de Planti. Es la primera función de IA
(paso 8), así que nacen con ella el registro de consumo y el tope por cuenta.

## Elección del modelo

Se compararon Opus 5.6, Sonnet 5.6 y Haiku 5.5 con 8 fotos de diagnóstico publicado
(extensiones universitarias y Wikimedia Commons), sin darles ubicación, luz ni cuidados.

| | Opus 5.6 | Sonnet 5.6 | Haiku 5.5 |
|---|---|---|---|
| Acertó como primera hipótesis | 4 de 8 | 4 de 8 | 3 de 8 |
| Lo mencionó en la lista | 7 de 8 | 6 de 8 | 6 de 8 |
| Segundos por análisis | 9,2 | 7,9 | 6,9 |
| US$ por análisis | 0,032 | 0,016 | 0,0008 |

Son pocas fotos: alcanza para elegir por dónde empezar, no para decir cuánto acierta. Las plagas
visibles salieron bien; la luz y el riego, no. Por eso la pantalla pregunta cuánta luz recibe la
planta. Haiku puso "falta de riego" primero en una planta con exceso.

Las fotos y el script quedaron fuera del repo: la mayoría no tiene licencia para redistribuir.

## Qué se hizo

- **Base:** `plant_diagnoses` y `ai_usage`, en la migración `0004`. Son tablas nuevas, no toca
  las que ya están.
- **Servidor:** `server/doctor/diagnose.ts` arma el pedido (foto, datos de la planta, luz y
  últimos 15 cuidados), llama al modelo y guarda el resultado. `server/ai/usage.ts` lleva el
  consumo y el tope: 5 análisis cada 24 horas y 30 cada 30 días, por cuenta.
- **Pantalla:** `components/doctor/plant-doctor.tsx`, en el detalle de la planta y sólo con
  acceso a la IA. Muestra los últimos 10 diagnósticos.
- **Foto:** `lib/shrink-photo.ts` la achica a 1500 px en el navegador. Al redibujarla pierde los
  metadatos, incluida la ubicación.
- **Dependencias:** `ai` 7.1.4 y `@ai-sdk/anthropic` 4.0.119, fijas y con más de dos semanas
  (D-005). Esa versión no nombra a Sonnet 5.6 y lo trata como Sonnet 5; se miró el pedido que
  manda y es el correcto.

## Cómo se verificó

- 11 tests nuevos (109 en total) con un modelo de mentira: acceso, planta ajena, topes con
  pedidos simultáneos, qué se le manda al modelo, consumo y fallas. `tests/setup.ts` borra
  `ANTHROPIC_API_KEY`, así que los tests nunca gastan.
- `lint`, `tsc` y `next build`.
- `next start` con una copia de la base, en Chromium a 375 y 1100 px, con tema claro y oscuro:
  un análisis real, un archivo que no es una foto, una cuenta sin acceso y el servidor caído.
  Una foto de 4032 px con GPS salió de 1500 px, 153 KB y sin metadatos.
- Los dos casos de luz que habían fallado, con el código final: con "Sol directo" la orquídea da
  exceso de sol entre las dos primeras causas, y la echeveria ya no sale "sana". Las
  instrucciones se ajustaron mirando esas fotos, así que no prueban que acierte con otras.
- Los 5 análisis reales costaron US$ 0,09: unos US$ 0,018 cada uno.
- **No probado:** plantas sanas (podría inventar problemas), un celular real (cámara, HEIC),
  Vercel ni Turso.

## Para producción

- `ANTHROPIC_API_KEY` en Vercel, sólo en Production. En Preview, otra clave o ninguna: sin ella
  la función avisa que no pudo analizar y el resto de la app anda.
- Un límite de gasto en la consola de Anthropic. El tope de Planti es por cuenta, no global.
- Dar acceso desde `/admin`. Un admin tampoco lo tiene por ser admin (D-017).

## Pendiente

- El consumo se guarda, pero ninguna pantalla lo muestra.
- El backup no incluye los diagnósticos (el formato v2 no los contempla).
- No se puede borrar un diagnóstico suelto: se borran con la planta.
