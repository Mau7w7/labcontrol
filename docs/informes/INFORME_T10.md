# Informe de ejecución T10: Integración frontend–backend

**Plan:** [PLAN_DESARROLLO.md](../PLAN_DESARROLLO.md) · **Commit:** `feat(integracion): proxy, build único, zona horaria y ajustes de UI (T10)`

## Instrucción dada al agente

> Ejecuta exclusivamente la tarea T10 del documento PLAN_DESARROLLO.md. Antes de modificar archivos revisa la estructura actual del proyecto, comprueba las dependencias existentes, identifica los archivos que necesitas modificar y explica brevemente cómo implementarás la tarea. Después desarrolla la funcionalidad. Al terminar ejecuta las pruebas correspondientes, verifica que no se hayan afectado funcionalidades anteriores, identifica errores o advertencias, documenta los archivos modificados y genera un informe de ejecución en Markdown. No continúes con la siguiente tarea sin mi autorización.

## Análisis previo

- En desarrollo, Vite redirige `/api` al puerto 3000 (sin problemas de CORS).
- Para la demostración conviene un solo puerto: el backend sirve `frontend/dist` si existe.
- Se ejecutó un recorrido de punta a punta en un navegador real (Chrome con Playwright) con los cuatro roles.

## Implementación

- `app.js` sirve los archivos estáticos y devuelve `index.html` para las rutas del cliente.
- `npm run dev` en la raíz levanta API y frontend con `concurrently`.
- Corrección de zona horaria: "hoy" se calcula en `America/Mexico_City` (variable `ZONA_HORARIA`).
- Ajustes de estilo detectados en las capturas (subrayado en botones-enlace, códigos que se partían en dos líneas).

## Archivos creados o modificados

- `backend/src/app.js`
- `backend/src/utils/fechas.js`
- `backend/prisma/seed.js`
- `backend/tests/helpers.js`
- `backend/.env.example`
- `frontend/src/styles.css`

## Pruebas ejecutadas

- Recorrido completo en navegador: alumno solicita LAP-001 y CAB-002 → docente autoriza → encargado entrega → devolución con CAB-002 dañado → reporte resuelto como reparado → alumno ve el seguimiento. 0 errores en la consola del navegador. Capturas en `docs/capturas/`.
- Un alumno que entra a `/usuarios` es redirigido al panel.
- `npm run dev` en la raíz: `http://localhost:5173/api/health` responde a través del proxy.
- `npm test` con zonas horarias extremas (`Pacific/Kiritimati`, UTC+14, y `Pacific/Pago_Pago`, UTC−11): 52/52.

## Verificación de funcionalidades anteriores

`npm test`: 52/52.

## Errores y advertencias

- **Error real encontrado:** `hoy()` usaba la fecha UTC. En México, de las 18:00 a la medianoche ya es el día siguiente en UTC, así que el sistema habría rechazado solicitudes para "hoy" por la tarde. Se corrigió calculando la fecha en la zona horaria de la universidad y se verificó con zonas extremas.

## Revisión del equipo

- [ ] Revisamos el código generado y entendemos cómo funciona.
- [ ] Ejecutamos la aplicación y comprobamos el resultado.
- [ ] Autorizamos continuar con la siguiente tarea.
