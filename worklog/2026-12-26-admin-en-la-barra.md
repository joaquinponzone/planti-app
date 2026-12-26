# `/admin` en la barra

2026-12-26 · rama `feat/backoffice`

## Por qué

El acceso al [backoffice](2026-12-26-backoffice.md) estaba dentro del menú de la cuenta, junto a
exportar, importar y salir. Es otra sección de la app, no una opción del perfil.

## Qué se hizo

- **`components/admin-link.tsx`:** "Usuarios" tiene su propio botón en la barra, sólo para
  admins. En el celular es un ícono; desde `md` muestra también el texto.
- Es verde siempre, para distinguirlo de los ajustes. En `/admin` queda hundido, con
  `aria-current="page"`.
- El menú de la cuenta queda igual para todos: exportar, importar y salir.
- La barra entra en 320 px con cuatro botones y "Volver": menos separación bajo 360 px.

## Cómo se verificó

- `lint`, `tsc` y los tests. No hay tests de componentes: lo visual se miró en el navegador.
- `next start` en una copia con otra base, a 320, 375 y 1100 px, con tema
  claro y oscuro. Un usuario común no ve el enlace y `/admin` le sigue dando 404.
- **No probado:** un celular real.
