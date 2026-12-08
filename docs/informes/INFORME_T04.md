# Informe de ejecución T04: Catálogo, inventario y disponibilidad

**Plan:** [PLAN_DESARROLLO.md](../PLAN_DESARROLLO.md) · **Commit:** `feat(equipos): catálogo, inventario y disponibilidad (T04)`

## Instrucción dada al agente

> Ejecuta exclusivamente la tarea T04 del documento PLAN_DESARROLLO.md. Antes de modificar archivos revisa la estructura actual del proyecto, comprueba las dependencias existentes, identifica los archivos que necesitas modificar y explica brevemente cómo implementarás la tarea. Después desarrolla la funcionalidad. Al terminar ejecuta las pruebas correspondientes, verifica que no se hayan afectado funcionalidades anteriores, identifica errores o advertencias, documenta los archivos modificados y genera un informe de ejecución en Markdown. No continúes con la siguiente tarea sin mi autorización.

## Análisis previo

- Categorías y laboratorios se comportan igual (catálogos simples): se generan con una misma función para no duplicar código.
- La disponibilidad es la regla más delicada (RN05): un equipo está ocupado si tiene una solicitud AUTORIZADA o ENTREGADA cuyas fechas se traslapan con las pedidas.
- Caso borde detectado: un préstamo ENTREGADO y vencido mantiene el equipo fuera del laboratorio por tiempo indefinido; se trata como ocupado en cualquier fecha.

## Implementación

- `disponibilidad.js` con `buscarConflictos()` reutilizable (se usa también en solicitudes).
- `GET /api/equipos` con filtros por texto, categoría, laboratorio y estado; si recibe `desde` y `hasta`, marca `disponibleEnRango` en cada equipo.
- El estado de un equipo no se puede editar con `PATCH`: solo cambia por préstamos, daños o baja, para que todo quede en el historial.
- Baja lógica `POST /api/equipos/:id/baja` con motivo; se rechaza si el equipo está prestado o comprometido (RN13).

## Archivos creados o modificados

- `backend/src/modules/catalogo/*`
- `backend/src/modules/equipos/*`
- `backend/src/utils/fechas.js`
- `backend/src/app.js`
- `backend/tests/equipos.test.js`

## Pruebas ejecutadas

- `npm test`: 25 pruebas, 25 aprobadas (10 nuevas).

## Verificación de funcionalidades anteriores

Las 15 pruebas de T03 siguen en verde.

## Errores y advertencias

- Ninguno.

## Revisión del equipo

- [ ] Revisamos el código generado y entendemos cómo funciona.
- [ ] Ejecutamos la aplicación y comprobamos el resultado.
- [ ] Autorizamos continuar con la siguiente tarea.
