# Informe de ejecución T03: Autenticación, roles y usuarios

**Plan:** [PLAN_DESARROLLO.md](../PLAN_DESARROLLO.md) · **Commit:** `feat(auth): registro, login JWT, roles y gestión de usuarios (T03)`

## Instrucción dada al agente

> Ejecuta exclusivamente la tarea T03 del documento PLAN_DESARROLLO.md. Antes de modificar archivos revisa la estructura actual del proyecto, comprueba las dependencias existentes, identifica los archivos que necesitas modificar y explica brevemente cómo implementarás la tarea. Después desarrolla la funcionalidad. Al terminar ejecuta las pruebas correspondientes, verifica que no se hayan afectado funcionalidades anteriores, identifica errores o advertencias, documenta los archivos modificados y genera un informe de ejecución en Markdown. No continúes con la siguiente tarea sin mi autorización.

## Análisis previo

- Se necesitan dos middlewares: `authenticate` (verifica el JWT) y `authorize(...roles)` (verifica el rol).
- Para que un usuario desactivado pierda acceso de inmediato, `authenticate` vuelve a leer el usuario en la base en cada petición en lugar de confiar solo en el token.
- Zod 4 incluye mensajes en español (`z.locales.es()`).

## Implementación

- `POST /api/auth/registro` ignora cualquier rol enviado y crea siempre un Alumno (RN15).
- `POST /api/auth/login` devuelve `{ token, usuario }` sin el hash de la contraseña; rechaza cuentas inactivas (RN16).
- Módulo `usuarios` exclusivo del Administrador, salvo `GET /api/usuarios/docentes` que necesita el alumno para elegir quién autoriza.
- El administrador no puede desactivarse ni quitarse el rol (RN16).
- Infraestructura de pruebas: `vitest.config.js` usa `DATABASE_URL_TEST` y `globalSetup` aplica las migraciones a esa base.

## Archivos creados o modificados

- `backend/src/middlewares/auth.js`
- `backend/src/middlewares/validate.js`
- `backend/src/utils/historial.js`
- `backend/src/modules/auth/*`
- `backend/src/modules/usuarios/*`
- `backend/vitest.config.js`
- `backend/tests/globalSetup.js`
- `backend/tests/helpers.js`
- `backend/tests/auth.test.js`
- `backend/tests/usuarios.test.js`

## Pruebas ejecutadas

- `npm test`: 15 pruebas, 15 aprobadas.
- Pruebas manuales con curl: login de admin, 403 al listar usuarios como alumno, 400 con mensajes en español al registrar datos inválidos.

## Verificación de funcionalidades anteriores

`GET /api/health` y la migración siguen funcionando (prueba incluida en `auth.test.js`).

## Errores y advertencias

- El primer `globalSetup` usaba `prisma migrate reset --force`; Prisma bloquea ese comando cuando lo ejecuta un agente de IA sin consentimiento explícito. Se cambió a `prisma migrate deploy` y cada archivo de pruebas vacía las tablas con `TRUNCATE`, que es más rápido y no borra la base de desarrollo.
- Se renombró al docente del seed para no usar el nombre real del profesor del curso.

## Revisión del equipo

- [ ] Revisamos el código generado y entendemos cómo funciona.
- [ ] Ejecutamos la aplicación y comprobamos el resultado.
- [ ] Autorizamos continuar con la siguiente tarea.
