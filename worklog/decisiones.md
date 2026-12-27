# Decisiones

La más nueva arriba. Una decisión revertida no se borra: se marca **reemplazada por** la nueva.

---

## D-025 · Planti Doctor: Sonnet 5.6, directo a Anthropic, sin guardar la foto

2026-12-26

**Decisión:** el análisis de fotos usa Claude Sonnet 5.6 con el AI SDK y una clave de Anthropic.
Se guarda el diagnóstico, no la foto. Cada cuenta puede hacer 5 análisis cada 24 horas y 30 cada
30 días.

**Por qué:** en la comparación acertó de entrada tanto como Opus por la mitad del precio, y Haiku
confundió exceso con falta de riego ([entrada](2026-12-26-planti-doctor.md)). Sin guardar la foto,
la función no depende del paso 7.

**Reglas:**
- El consumo se anota antes de llamar al modelo, y contar y anotar es una sola sentencia. Si el
  proveedor rechaza el pedido, el cupo vuelve; si se corta sin respuesta, no.
- `ai_usage` no se borra con la planta: si no, borrarla devolvería cupo.
- Al modelo van la foto y los datos de esa planta. Nunca el email ni otras plantas.
- Los errores del SDK traen el pedido entero: al log van sólo el nombre, el código y el mensaje.
- Ningún test llama al modelo de verdad.

**Descartado:** Vercel AI Gateway (permite un tope de gasto por proyecto, pero suma una cuenta con
créditos aparte; con el AI SDK, cambiar después es poco) y guardar la foto (necesita separar
antes el Blob de Preview, ver paso 7).

## D-024 · Las archivadas se ven y se restauran, pero la app no archiva

2026-12-26

**Decisión:** las plantas archivadas, que sólo llegan en un backup, aparecen plegadas al final de
la lista con un botón para restaurarlas.

**Por qué:** se importaban y se contaban como agregadas, pero ninguna pantalla las mostraba.

**Descartado:** importarlas como activas (llenaría la lista de plantas que alguien sacó a
propósito) y sumar un botón para archivar (es una función nueva, nadie la pidió).

## D-023 · Cabeceras de seguridad fijas, con CSP sin nonce

2026-12-26

**Decisión:** las cabeceras van en `next.config.mjs`, iguales para todas las rutas. La CSP sólo
permite recursos del propio sitio, con `'unsafe-inline'` para scripts y estilos.

**Por qué:** un nonce por pedido obliga a renderizar todas las páginas en el momento. La app no
muestra HTML escrito por usuarios, así que ese costo no se justifica hoy.

**Reglas:**
- Un recurso de otro dominio se suma a la CSP. Las fotos (paso 7) van a necesitar el de Vercel
  Blob en `img-src`.
- Sin `upgrade-insecure-requests`: rompe probar desde el celular por HTTP en la red local.

## D-022 · "Salir" revoca el token, no sólo la cookie

2026-12-26

**Decisión:** al salir se guarda el SHA-256 del token en `revoked_sessions`, y `readSession` lo
rechaza. La fila se borra cuando el token ya venció.

**Por qué:** el JWT vale 30 días. Con sólo borrar la cookie, una copia seguía entrando.

**Reglas:**
- Salir cierra sólo ese dispositivo. Para cerrarlos todos está el cambio de contraseña
  (`sessionVersion`).
- Si la base falla, "Salir" muestra el error: no puede decir que cerró una sesión que sigue viva.

**Descartado:** subir `sessionVersion` al salir (cerraría también los otros dispositivos) y una
tabla con todas las sesiones (hoy no hay pantalla que la use).

## D-021 · Los formularios también avisan en el lugar

2026-12-26

**Decisión:** extiende D-020 a todo `<form action>`. `useFormAction` convierte una falla de red
en el `error` del formulario y conserva lo enviado. Lo que no es un formulario ni un botón
simple usa `settleAction`, que devuelve el resultado entero.

**Por qué:** perder la pantalla con un formulario lleno es peor que con un botón.

**Reglas:**
- Ningún componente usa `useActionState` directo, tampoco los formularios sin campos (amplía
  D-012, que lo pedía sólo donde se escribe).
- Las contraseñas se vuelven a escribir: no se conservan (D-012).

## D-020 · Un botón que falla avisa en el lugar

2026-12-26

**Decisión:** toda Server Action que se llama desde un botón pasa por `runAction`
(`lib/run-action.ts`), que devuelve el mensaje de error en vez de tirar. El mensaje se muestra
al lado de lo que se tocó.

**Por qué:** en una transición, un error de red llega a `error.tsx` y reemplaza toda la
pantalla. En una PWA que se usa caminando por la casa, quedarse sin señal es normal.

**Reglas:**
- Un diálogo que falla queda abierto, con lo que se escribió.
- `runAction` deja pasar los `redirect()` y `notFound()` de Next: una sesión vencida va al
  login.

**Descartado:** `experimental.useOffline` de Next (es experimental, deja el botón cargando sin
decir por qué y no cubre los errores del servidor).

## D-019 · Tope de emails por IP, además del de cada cuenta

2026-12-26

**Decisión:** 10 pedidos por hora y por IP, sumando registro, reenvío y recuperar contraseña.

**Por qué:** el tope por cuenta no frena a quien usa un email distinto cada vez. Así cualquiera
podía mandarle correo de Planti a desconocidos y agotar el cupo de Resend.

**Reglas:**
- Cuenta igual exista o no la cuenta: si no, el tope diría qué emails están registrados.
- Un pedido rechazado no cuenta, así que insistir no alarga la espera.
- Se guarda la IP sin el email, y las filas de más de una hora se borran con el pedido
  siguiente.

**Límite conocido:** quien use muchas IPs lo esquiva, y una conexión compartida por mucha gente
puede llegar al tope. Si pasa, revisar el número o sumar un captcha.

**Descartado:** un tope global por día (cualquiera podría bloquearle el registro a todos).

## D-018 · La contraseña se elige al confirmar el email, no al registrarse

2026-12-26

**Decisión:** el registro pide sólo el email. La contraseña se elige en la pantalla que abre
el enlace, y guardarla confirma la cuenta. Hasta ese momento la cuenta no tiene contraseña.

**Por qué:** registrarse no prueba que el email sea de uno. Con la contraseña puesta en el
registro, quien se registraba primero con un email ajeno se quedaba con acceso a la cuenta
cuando la dueña la confirmaba. Abrir el enlace sí prueba quién controla el buzón.

**Reglas:**
- Ninguna contraseña cargada antes de confirmar sobrevive a la confirmación.
- Un enlace de confirmación sólo sirve para una cuenta sin confirmar. En una confirmada, la
  contraseña la cambia el reset, que además cierra las sesiones.
- El registro responde y tarda lo mismo exista o no la cuenta (D-003).

**Costo:** la contraseña se elige en el dispositivo donde se abre el email.

**Descartado:** pisar la contraseña en cada registro y guardar una con cada enlace. En los dos
gana quien se registra último, que puede ser el atacante.

## D-017 · La IA es una beta cerrada; el registro sigue abierto

2026-12-26

**Decisión:** cualquiera puede registrarse y cuidar sus plantas. Las funciones de IA son
sólo para las cuentas a las que un admin les da acceso desde `/admin`
(`users.ai_access_at`; null es sin acceso).

**Por qué:** lo que cuesta plata por uso es la IA, no guardar plantas. Con los dos permisos
separados, quienes ya usan Planti son los candidatos para la beta, y más adelante se puede
cobrar la IA sin sacarle nada a nadie.

**Reglas:**
- Toda función de IA chequea `user.aiAccessAt` en el servidor. Esconder el botón no alcanza.
- Un admin no tiene IA por ser admin: se la da como a cualquiera. Un permiso, una columna.
- El rol se cambia sólo con `scripts/set-role.ts`. Ninguna pantalla ni acción lo escribe.
- El rol y el acceso se leen de la base en cada pedido, no del JWT: sacarlos corre al
  instante.
- El admin ve cuántas plantas tiene una cuenta, no sus nombres, notas ni historial.
- Los emails ajenos no van en la URL: el buscador de `/admin` filtra en el navegador (al
  revés que D-013).

**Descartado:** cerrar toda la app con lista de espera (suma fricción para proteger algo que
no cuesta), una lista de emails de admin en una variable de entorno (cambiarla exige otro
deploy), un proyecto aparte para el backoffice (otra auth y otro deploy para una pantalla) y
el subdominio `backoffice.planti.casa` (la cookie de sesión vale sólo para `planti.casa`, y
con el mismo código y la misma base no protege más que el chequeo de rol). Revisar lo del
subdominio si lo usan personas ajenas a Planti o si el admin necesita una sesión propia.

## D-016 · El celular se diseña para el dedo, no para un mouse chico

2026-12-26

**Decisión:** lo que depende de cómo se toca mira el puntero (`touch:`, o sea
`pointer: coarse`) y no el ancho; el ancho (`md:`) decide sólo la distribución. En
pantallas táctiles no hay estilos de `hover` y todo control mide 44 px como mínimo.

**Por qué:** el `hover` quedaba pegado después de tocar, y una acción que sólo aparecía
con hover (borrar del historial) era invisible en el celular.

**Reglas:**
- Nada se muestra sólo con hover. Si se esconde con mouse, lleva `touch:opacity-100`.
- El gesto de hundirse es la clase `neo-press`, no clases `hover:` sueltas.
- Un diálogo con un campo de texto va arriba en el celular: centrado queda en la zona del
  teclado.

**Descartado:** la barra de arriba fija (en Safari tapaba el principio de la página al
navegar, y ocupa lugar para botones que casi no se usan) y una barra inferior de
navegación (la app tiene una sola pantalla principal; ver también D-011).

## D-015 · Un backup viejo se reconoce por nombre, ubicación e historial

2026-11-10

**Decisión:** al importar un backup del formato viejo, una planta se saltea si la cuenta
ya tiene una con el mismo nombre y ubicación cuyo historial contiene todos sus cuidados
(mismo tipo y mismo instante). Cada planta de la cuenta empareja con una sola del archivo.

**Por qué:** importar dos veces el mismo archivo viejo duplicaba todas las plantas (pasó
con el backup real: 121 plantas de 44). Los ids de ese formato no sirven y la pantalla
sólo avisaba; un aviso no alcanza.

**Reglas:**
- "Contiene" y no "es igual": regar después de importar no puede romper el reconocimiento.
- Una planta creada a mano con el mismo nombre no tapa a la del archivo si no tiene ese
  historial.
- Dos plantas del archivo sin cuidados, mismo nombre y ubicación, sólo se distinguen por
  cantidad: es el único caso donde dos plantas distintas se pueden confundir.

**Descartado:** usar los ids viejos con un prefijo (no quedan guardados en ningún lado,
así que no reconocen lo importado antes) y un script para borrar las copias que ya
estaban (se borran a mano y se vuelve a importar).

## D-014 · Ambientes plegables, recordados en una cookie del dispositivo

2026-11-10

**Decisión:** todos los ambientes de la lista se pliegan con el mismo encabezado (flecha,
nombre, contadores de estado y cantidad de plantas), más un "Plegar todos / Desplegar
todos". Lo plegado se guarda en la cookie `planti_collapsed` y el servidor la lee.

**Por qué:** para concentrarse en un ambiente a la vez. Antes sólo se plegaban los
ambientes "todos al día", justo los que menos estorban.

**Reglas:**
- Plegado oculta las tarjetas, no el aviso: los contadores rojo y amarillo siguen en el
  encabezado.
- "Plegar todos" actúa sobre los ambientes a la vista: con un filtro puesto, no toca los
  que el filtro escondió.
- Cookie y no `localStorage`: con `localStorage` la página llegaría abierta y se cerraría
  después de cargar. Y no en la base: es el armado de cada pantalla, no un dato de la
  cuenta.
- La cookie sólo guarda ambientes que existen; uno renombrado se descarta al guardar.

**Descartado:** un botón "Solo este" por ambiente (más directo, pero carga cada
encabezado) y un acordeón que abre uno solo a la vez (obliga a cerrar para comparar).

## D-013 · Filtro por estado de riego, en la URL y con los nombres de los umbrales

2026-11-10

**Decisión:** chips "Peligro", "Aviso" y "Al día" arriba de la lista, con la cantidad de
cada uno. Se pueden prender varios; ninguno es "todas". El filtro vive en la URL
(`?status=danger,warning`) y se cambia con `history.replaceState`, sin ir al servidor.

**Por qué:** la pregunta al abrir la app es "¿qué riego hoy?". La lista ya ordena por
urgencia dentro de cada ambiente, pero con muchas plantas las atrasadas quedan repartidas
entre grupos. Los ambientes se mantienen: sirven para recorrer la casa regando.

**Reglas:**
- Los nombres son los de "Configurar alertas", no colores: el color solo no alcanza
  (modo oscuro, daltonismo).
- Una planta nunca regada no tiene estado (`getWateringStatus` devuelve `null`): se pinta
  como al día pero ningún chip la cuenta. Sólo aparece sin filtro.
- `replaceState` y no `pushState`: tocar chips no llena el historial. El filtro igual
  sobrevive a recargar y a volver desde el detalle.
- Pensado para el paso 6: el aviso push puede abrir `/?status=danger,warning`.

**Descartado:** un filtro "verde / amarillo / rojo" con nombres de color, y guardar el
filtro en `localStorage` (no se puede linkear y queda pegado sin que se vea por qué).

## D-012 · Formularios con `useFormAction`, no `useActionState` directo

2026-11-10

**Decisión:** todo `<form action={...}>` con campos que se tipean usa `useFormAction`
(`lib/use-form-action.ts`). Recuerda lo enviado y los campos lo usan de `defaultValue`.

**Por qué:** React 19 resetea el formulario cuando termina la acción, también si el
servidor devolvió un error. Con `useActionState` solo, el mensaje de error aparecía con
los campos vueltos a lo guardado (umbrales, editar planta) o vacíos (el email del login).
Se vio en la pasada por el navegador; ningún test lo cubría.

**Reglas:**
- `keep` lista los campos a recordar. Nunca una contraseña: quedaría escrita en el DOM.
- Los campos siguen sin controlar (`defaultValue`, no `value` + `onChange`): el reset usa
  el `defaultValue` del último render, que ya trae lo enviado.

**Descartado:** devolver los valores desde la Server Action (los manda ida y vuelta por la
red sin necesidad) y pasar los formularios a controlados (un `useState` por campo en
cada formulario).

## D-011 · PWA instalable, sin service worker por ahora

2026-11-10

**Decisión:** manifest, íconos y metadata de iOS, como en futclub. Sin service worker
hasta las push (paso 6), y cuando llegue, sin handler de `fetch`.

**Por qué:** instalar y abrir sin barra del navegador no necesita SW. El único uso que
tiene planeado es recibir push; cachear páginas con datos de la cuenta abre problemas
(datos viejos, otra cuenta en el mismo dispositivo) que no resuelven nada pedido.

**Reglas:**
- Los íconos salen de `lib/plant-mark.ts` con `bun run icons` y se commitean. No se
  dibujan aparte: la marca es una sola.
- `statusBarStyle: "default"`: el contenido arranca debajo de la barra de estado y no
  hace falta `viewport-fit: cover` ni compensar `safe-area-inset`. Si algún día hay una
  barra inferior fija, revisar.
- `manifest.webmanifest` y `sw.js` siguen exentos en el matcher de `proxy.ts`.

**Descartado:** escalar el favicon de 96 px (borroso), `next-pwa` (sin mantenimiento, no
soporta Next 16).

## D-010 · Exportar e importar los datos de la cuenta, desde la app

2026-11-10

**Decisión:** cada usuario puede descargar sus datos (`/api/export`, formato v2) e
importar un backup (`/import`), tanto v2 como el formato viejo de `localStorage`.
Importar **sólo agrega**: nunca borra ni modifica. Reemplaza en parte a D-007 y D-008.

**Por qué:** es portabilidad de los datos de la cuenta, no un resto del modo local
(lo que descartó D-007). Y resuelve el backup de la usuaria sin que el admin tenga que
correr un script por ella.

**Reglas:**
- Vista previa en el navegador con la misma conversión (`lib/backup.ts`); el servidor
  la vuelve a hacer al confirmar y no acepta lo que arma el cliente.
- Importar dos veces el mismo archivo v2 no duplica, sea de la propia cuenta o de otra
  (ids derivados de cuenta + id original). El formato viejo no lo permite: la vista
  previa avisa si la cuenta ya tiene plantas.
- Umbrales y zona horaria del backup se aplican **sólo si la cuenta está vacía**.
- Todo en un único `batch`: un viaje a la base y atómico.

**Descartado:** "reemplazar todo" (un archivo equivocado borraría la cuenta).
`scripts/import-backup.ts` se mantiene como herramienta de administración, sobre el
mismo código.

## D-009 · UI solo en español, sin framework de i18n

2026-11-10

**Decisión:** la pantalla, los emails y los mensajes de error están en español rioplatense
(voseo). Se adopta la regla de futclub: el dominio habla inglés, la pantalla habla español;
los valores del dominio se traducen una sola vez en `CARE_ACTIVITY_LABELS` (`lib/care.ts`).

**Por qué:** las dos usuarias hablan español. Un framework de i18n (`next-intl` o similar)
convierte cada texto en una clave de catálogo, exige detectar el idioma y escribir cada
texto y cada email N veces para siempre. Si aparece un público en otro idioma, pasar textos
inline a un catálogo es mecánico y acotado.

**Descartado:** varios idiomas con catálogo; quedarse en inglés (la app venía en inglés,
pero sus usuarias no).

## D-008 · La importación del backup es un script, no una función de la app

> **Reemplazada por D-010:** la importación pasó a la app. El script queda como
> herramienta de administración.

2026-11-10

**Decisión:** los datos de `localStorage` se pasan a la base con `scripts/import-backup.ts`
(paso 4b), que corre quien administra la app, una sola vez. La app no detecta ni ofrece
importar datos locales.

**Por qué:** según Vercel Analytics, Planti tiene una sola usuaria recurrente. Una
pantalla de importación (tarjeta, idempotencia, topes, detección de la planta de ejemplo)
sería código para un caso que no existe.

**Descartado:** mostrar las plantas locales en la lista con un indicador y un botón
"sincronizar". Obligaba a la UI a manejar dos tipos de planta, y eso es el modo dual de la
D-004 por la puerta de atrás.

## D-007 · Sin export/import de localStorage

> **En parte reemplazada por D-010:** volvió el export/import, pero de los datos de la
> cuenta y desde el servidor.

2026-11-10

**Decisión:** se eliminó el menú Data (Import/Export de `localStorage`).

**Por qué:** con los datos en la base deja de tener sentido. Si hace falta un export de la
cuenta, se agrega como descarga desde el servidor.

## D-006 · Emails con Resend

2026-11-10

**Decisión:** Resend, con `RESEND_API_KEY` y `RESEND_FROM_DOMAIN` (el remitente es
`noreply@<dominio>`). En local, sin clave, los links se imprimen en la consola.

**Por qué:** ya se usa en matchday. Sin emails no hay forma de recuperar la contraseña.

## D-005 · Next 16 antes de portar el auth

2026-11-10

**Decisión:** actualizar de Next 14.2 a 16 (y React 19) antes de escribir el auth.

**Por qué:** el auth de futclub está escrito para Next 16 (`proxy.ts`, `await cookies()`).
Adaptarlo hacia atrás y después migrarlo de nuevo era hacer el trabajo dos veces.

**Detalle:** se eligió `16.4.3` y no la última (`16.4.6`, del día anterior): ninguna versión
con menos de dos semanas.

## D-004 · Cuenta obligatoria, sin modo local

2026-11-10

**Decisión:** para usar Planti hay que tener cuenta. No queda un modo "solo en este
navegador".

**Por qué:** mantener los dos modos implica dos implementaciones de cada operación, una UI
que contemple escrituras síncronas y asíncronas, y un modo local sin push (que es la razón
de esta etapa). Terminaría siendo una segunda Planti, peor, para casi nadie.

**Para quien cuida su privacidad:** se pide lo mínimo (email y contraseña).

## D-003 · Auth propio portado de futclub, no Better Auth

2026-11-10

**Decisión:** usuario y contraseña con la implementación de futclub (JWT con `jose`,
`sessionVersion`, tokens de un solo uso guardados como hash), pero con Server Actions en
lugar de Hono.

**Por qué:** ya está probada en producción y se conoce entera. Better Auth no es un
servicio externo (es una librería que guarda en la base propia), pero sumarla no aportaba
nada que esto no tuviera.

**Mejoras sobre futclub:** límite de intentos de login, un único `getSecret()` también para
el proxy, bcrypt contra un hash falso si el email no existe, el registro no revela si un
email ya tiene cuenta, contraseña de 8 caracteres a 72 bytes, y confirmar el email requiere
un clic (POST).

**Descartado:** iron-session (matchday, recomendados): un reset no cierra las sesiones
abiertas y no verifica el email.

## D-002 · Desarrollo contra una base local

2026-11-10

**Decisión:** en local, sin `TURSO_DATABASE_URL`, se usa `file:local.db`. En Vercel la
variable es obligatoria (sin ella el build falla). Las migraciones corren en el build, y un
deploy de preview se niega a migrar la base de producción.

**Por qué:** se puede romper y resetear la base local sin miedo, y producción solo cambia
al mergear a `main`.

## D-001 · Turso + Drizzle

2026-11-10

**Decisión:** SQLite en Turso, con Drizzle como ORM.

**Por qué:** la app se deploya en Vercel, y Turso tiene un driver que funciona desde
cualquier lado. Los datos son chicos y relacionales. Drizzle deja el esquema casi igual en
SQLite y Postgres, así que cambiar de proveedor después sería barato.

**Descartado:**
- **Cloudflare D1:** tiene sentido solo si la app corre en Workers; desde Vercel se accede
  por REST, más lento e incómodo.
- **Neon / Supabase (Postgres):** igual de válidos. Supabase traía auth incluido, pero ata
  más al proveedor y pausa los proyectos inactivos.
