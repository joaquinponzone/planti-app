# Formularios, importación y /admin sin conexión

2026-12-26 · rama `feat/backoffice`

Decisión: [D-021](decisiones.md#d-021--los-formularios-también-avisan-en-el-lugar)

## Por qué

Era lo que quedaba pendiente de los
[arreglos de la auditoría](2026-12-26-arreglos-de-la-auditoria.md): los botones de cuidados ya
avisaban en el lugar, pero mandar un formulario sin conexión todavía reemplazaba la pantalla
por "Algo salió mal", con lo escrito adentro.

## Qué se hizo

- **`lib/run-action.ts`:** `settleAction` convierte una falla en un estado con `error`.
  `runAction` (botones) y `rememberSubmitted` (formularios) salen de ahí.
- **Formularios:** `useFormAction` ya lo trae resuelto, así que cubre planta, alertas, login,
  registro y recuperar contraseña. Confirmar el email, cambiar la contraseña y los reenvíos
  usaban `useActionState` directo y pasaron al hook.
- **Importar:** el archivo queda elegido para reintentar. Es seguro aunque la importación sí
  haya llegado, porque lo que ya está en la cuenta no se repite (D-010, D-015).
- **`/admin` y "Salir"** también avisan en el lugar.
- **Textos:** el mensaje es el mismo para todo y no nombra la acción. El error de "Configurar
  alertas" pasó al rojo de los demás: el anterior casi no se leía en modo oscuro.

## Cómo se verificó

- 4 tests nuevos (87 en total): el error queda en el formulario con lo enviado, el estado de la
  acción llega entero y un `redirect()` no se toma como falla.
- `lint`, `tsc` y `next build`.
- `next start` en una copia con otra base, a 375 px y con la red cortada: registro, elegir y
  cambiar la contraseña, reenvío, login, planta nueva, alertas, importar, dar acceso a la IA y
  salir. Todos avisan en el lugar. Reintenté con conexión login, planta, alertas, importar, IA
  y salir, y salieron bien.
- **No probado:** un corte real en un celular, ni a mano editar planta y recuperar contraseña,
  que usan el mismo hook.

## Pendiente

- Navegar o recargar sin conexión sigue sin funcionar: hace falta un service worker que
  guarde páginas, y D-011 lo descartó.
