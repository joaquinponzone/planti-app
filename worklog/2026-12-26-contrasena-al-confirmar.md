# La contraseña se elige al confirmar el email

2026-12-26 · rama `feat/backoffice`

Decisión: [D-018](decisiones.md#d-018--la-contraseña-se-elige-al-confirmar-el-email-no-al-registrarse)

## Por qué

Una auditoría del código encontró que se podía entrar a una cuenta ajena. Alguien registraba
un email que no era suyo, con su propia contraseña, y no lo confirmaba. Cuando la dueña del
email se registraba, la app ignoraba su contraseña sin avisar y le mandaba el enlace. Al
confirmar, la cuenta quedaba activa con la contraseña del otro.

## Qué se hizo

- **Registro:** pide sólo el email. `register` crea la cuenta con `passwordHash` vacío
  (`NO_PASSWORD`, en `server/auth/password.ts`). `verifyPassword` ya trata ese valor como un
  email inexistente: no entra ninguna contraseña y tarda lo mismo. Sin migración.
- **Confirmación:** el enlace lleva a "Elegí tu contraseña". `verifyEmailToken` guarda la
  contraseña y confirma el email en la misma transacción, y siempre pisa la que hubiera. Así
  quedan cubiertas también las cuentas sin confirmar que ya existían.
- **Cuentas ya confirmadas:** un enlace de confirmación no les cambia la contraseña. Eso lo
  hace sólo el reset, que además cierra las sesiones.
- **No revelar cuentas:** el registro ya no calcula un hash, que emparejaba los tiempos. Ahora
  los tres casos hacen las mismas dos consultas.
- **Enlace vencido:** la pantalla mandaba a entrar para pedir otro, y sin contraseña eso no
  funciona. Ahora manda a registrarse de nuevo, que reenvía el enlace.
- **Email:** el texto y el botón dicen que ahí se elige la contraseña.

## Cómo se verificó

- 8 tests nuevos en `tests/register.test.ts` (70 en total), sobre las Server Actions: el
  ataque con el atacante registrándose antes y después que la dueña, una cuenta sin confirmar,
  una cuenta del registro viejo, una contraseña inválida (no gasta el enlace) y un email ya
  confirmado. Reintroduciendo el problema en una copia, fallan 4.
- `lint`, `tsc` y `next build`.
- `next start` en una copia con otra base, en el navegador a 375 px: registro, enlace,
  contraseña corta, contraseña válida y sesión abierta.
- **No probado:** Vercel, Turso, el envío real por Resend, ni cómo guardan la contraseña los
  gestores de contraseñas (la pantalla del enlace no muestra el email).
