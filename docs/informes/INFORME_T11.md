# Informe de ejecución T11: Pruebas automatizadas y colección Postman

**Plan:** [PLAN_DESARROLLO.md](../PLAN_DESARROLLO.md) · **Commit:** `test: colección Postman con flujo completo y pruebas de permisos (T11)`

## Instrucción dada al agente

> Ejecuta exclusivamente la tarea T11 del documento PLAN_DESARROLLO.md. Antes de modificar archivos revisa la estructura actual del proyecto, comprueba las dependencias existentes, identifica los archivos que necesitas modificar y explica brevemente cómo implementarás la tarea. Después desarrolla la funcionalidad. Al terminar ejecuta las pruebas correspondientes, verifica que no se hayan afectado funcionalidades anteriores, identifica errores o advertencias, documenta los archivos modificados y genera un informe de ejecución en Markdown. No continúes con la siguiente tarea sin mi autorización.

## Análisis previo

- Las pruebas automatizadas se fueron escribiendo con cada módulo (T03–T07); faltaba la colección de Postman que pide el curso.
- La colección debe poder ejecutarse varias veces sin preparar datos a mano: los tokens, IDs y fechas se guardan en variables con scripts.

## Implementación

- 6 carpetas: salud, autenticación, catálogo, flujo de préstamo completo, permisos (401/403) y daños/administración.
- El equipo a prestar se elige automáticamente entre los disponibles en las fechas.

## Archivos creados o modificados

- `postman/LabControl.postman_collection.json`

## Pruebas ejecutadas

- `npx newman run postman/LabControl.postman_collection.json`: 36 peticiones, 51 aserciones, 0 fallos. Se ejecutó dos veces seguidas con el mismo resultado.

## Verificación de funcionalidades anteriores

`npm test`: 52/52.

## Errores y advertencias

- Ninguno.

## Revisión del equipo

- [ ] Revisamos el código generado y entendemos cómo funciona.
- [ ] Ejecutamos la aplicación y comprobamos el resultado.
- [ ] Autorizamos continuar con la siguiente tarea.
