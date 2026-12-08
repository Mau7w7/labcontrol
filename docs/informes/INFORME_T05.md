# Informe de ejecución T05: Solicitudes y autorización

**Plan:** [PLAN_DESARROLLO.md](../PLAN_DESARROLLO.md) · **Commit:** `feat(solicitudes): solicitud, cancelación y autorización (T05)`

## Instrucción dada al agente

> Ejecuta exclusivamente la tarea T05 del documento PLAN_DESARROLLO.md. Antes de modificar archivos revisa la estructura actual del proyecto, comprueba las dependencias existentes, identifica los archivos que necesitas modificar y explica brevemente cómo implementarás la tarea. Después desarrolla la funcionalidad. Al terminar ejecuta las pruebas correspondientes, verifica que no se hayan afectado funcionalidades anteriores, identifica errores o advertencias, documenta los archivos modificados y genera un informe de ejecución en Markdown. No continúes con la siguiente tarea sin mi autorización.

## Análisis previo

- Las reglas RN01 a RN07 y RN12 aplican a este módulo.
- Decisión: dos alumnos pueden tener solicitudes PENDIENTES del mismo equipo; solo la autorización compromete el equipo. Por eso al autorizar se vuelve a verificar la disponibilidad dentro de una transacción (RN07).
- El control de propiedad (alumno dueño, docente asignado) se hace en el servicio, no solo en la interfaz.

## Implementación

- Validación con Zod: 1 a 3 equipos sin repetir, fecha final ≥ inicial, motivo obligatorio.
- En el servicio: inicio no pasado, máximo 7 días, docente activo, máximo 2 solicitudes activas, bloqueo por préstamo vencido, equipos prestables y sin traslapes.
- Listado según el rol: el alumno ve las suyas, el docente las dirigidas a él, encargado y admin todas.
- Cada cambio de estado registra un movimiento en la misma transacción.

## Archivos creados o modificados

- `backend/src/modules/solicitudes/*`
- `backend/src/app.js`
- `backend/tests/solicitudes.test.js`

## Pruebas ejecutadas

- `npm test`: 36 pruebas, 36 aprobadas (11 nuevas, una por regla de negocio).

## Verificación de funcionalidades anteriores

Las pruebas de T03 y T04 siguen en verde.

## Errores y advertencias

- Ninguno.

## Revisión del equipo

- [ ] Revisamos el código generado y entendemos cómo funciona.
- [ ] Ejecutamos la aplicación y comprobamos el resultado.
- [ ] Autorizamos continuar con la siguiente tarea.
