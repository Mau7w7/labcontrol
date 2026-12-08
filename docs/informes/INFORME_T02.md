# Informe de ejecución T02: Base de datos: modelo, migración y datos semilla

**Plan:** [PLAN_DESARROLLO.md](../PLAN_DESARROLLO.md) · **Commit:** `feat(db): modelo de datos, migración inicial y seed (T02)`

## Instrucción dada al agente

> Ejecuta exclusivamente la tarea T02 del documento PLAN_DESARROLLO.md. Antes de modificar archivos revisa la estructura actual del proyecto, comprueba las dependencias existentes, identifica los archivos que necesitas modificar y explica brevemente cómo implementarás la tarea. Después desarrolla la funcionalidad. Al terminar ejecuta las pruebas correspondientes, verifica que no se hayan afectado funcionalidades anteriores, identifica errores o advertencias, documenta los archivos modificados y genera un informe de ejecución en Markdown. No continúes con la siguiente tarea sin mi autorización.

## Análisis previo

- El modelo sale del diagrama entidad-relación de `PROPUESTA_ARQUITECTURA.MD`.
- Los estados (equipo, solicitud, reporte) se modelan como `enum` de PostgreSQL para que la base rechace valores inválidos.
- Se eligió Prisma 6.19 (estable). La etiqueta `latest` de npm apuntaba a una versión candidata de Prisma 8, que no conviene para un proyecto escolar.

## Implementación

- 8 modelos: `Usuario`, `Categoria`, `Laboratorio`, `Equipo`, `Solicitud`, `SolicitudEquipo` (tabla intermedia con la condición de devolución), `ReporteDano` y `Movimiento` (historial).
- Fechas de préstamo como `@db.Date` (días completos, sin hora).
- Índices en los campos que más se filtran (estado, alumno, docente, fecha del movimiento).
- `seed.js` no destructivo: si ya hay usuarios, no hace nada. Crea un usuario por rol, 15 equipos, un préstamo en curso, una solicitud pendiente y un equipo dañado para la demostración.

## Archivos creados o modificados

- `backend/prisma/schema.prisma`
- `backend/prisma/migrations/…_init/migration.sql`
- `backend/prisma/seed.js`
- `backend/src/lib/prisma.js`

## Pruebas ejecutadas

- `npx prisma migrate dev --name init` aplicó la migración sin errores.
- `npm run db:seed` creó los datos; ejecutarlo una segunda vez no duplicó nada.
- Revisión de tablas con Prisma Studio.

## Verificación de funcionalidades anteriores

`GET /api/health` sigue respondiendo 200.

## Errores y advertencias

- Prisma avisa que la sección `prisma` de `package.json` quedará obsoleta en Prisma 7. Es solo un aviso; se mantiene por simplicidad.

## Revisión del equipo

- [ ] Revisamos el código generado y entendemos cómo funciona.
- [ ] Ejecutamos la aplicación y comprobamos el resultado.
- [ ] Autorizamos continuar con la siguiente tarea.
