# Pruebas, validación y puesta en funcionamiento (fase 8)

Este documento muestra, punto por punto, cómo se demuestra que LabControl resuelve el problema planteado. Sirve como guion para la presentación final.

## Resumen de resultados

| Prueba | Herramienta | Resultado |
|--------|-------------|-----------|
| Pruebas automatizadas de la API | Vitest + Supertest (`npm test`) | 52 de 52 aprobadas |
| Colección de endpoints | Postman / newman | 36 peticiones, 51 aserciones, 0 fallos |
| Recorrido de punta a punta en navegador | Chrome (Playwright) con los 4 roles | Completo, 0 errores en consola |
| Compilación del frontend | `npm run build` | Sin errores ni advertencias |

## Lo que pide el curso y cómo se demuestra

| Se debe demostrar | Cómo | Evidencia |
|-------------------|------|-----------|
| Que el frontend funciona | Abrir http://localhost:5173 (o :3000 con el build) e iniciar sesión con cada rol. | Capturas 01 a 15 |
| Que el backend responde correctamente | `GET /api/health` y la colección de Postman. | Carpeta "0. Salud" de Postman |
| Que existe comunicación entre ambos | Cada pantalla consume la API; en la pestaña Red del navegador se ven las peticiones `/api/...` con el token. | Captura 03 (catálogo con disponibilidad calculada por la API) |
| Que los datos se almacenan correctamente | Crear una solicitud, recargar la página y verla; revisar en Prisma Studio (`npm run db:studio --prefix backend`). | Captura 05 y 11 |
| Que las operaciones principales funcionan | Flujo completo: solicitar → autorizar → entregar → devolver con daño → resolver daño. | Capturas 03 a 11; carpeta "3. Flujo de préstamo" |
| Que las reglas de negocio se cumplen | Pruebas automatizadas, una o más por regla (tabla abajo). | `npm test` |
| Que los permisos se respetan | Pruebas 401/403 en cada módulo; un alumno que escribe `/usuarios` en la URL vuelve al panel. | Carpeta "4. Permisos" de Postman |
| Que no hay errores críticos | 0 errores en la consola del navegador durante el recorrido; 0 fallos en las pruebas. | Este documento |

## Reglas de negocio y su prueba automatizada

| Regla | Prueba (`backend/tests/`) |
|-------|---------------------------|
| RN01 Solo el alumno crea solicitudes | `solicitudes.test.js` › RN01 |
| RN02 1 a 3 equipos, máximo 7 días, sin fechas pasadas | `solicitudes.test.js` › RN02 |
| RN03 Máximo 2 solicitudes activas | `solicitudes.test.js` › RN03 |
| RN04 Bloqueo por préstamo vencido | `solicitudes.test.js` › RN04 |
| RN05 Sin traslapes ni equipos no prestables | `equipos.test.js` › RN05, `solicitudes.test.js` › RN05 y RN11 |
| RN06 Solo el docente asignado; rechazo con motivo | `solicitudes.test.js` › RN06 (2 pruebas) |
| RN07 Revalidación al autorizar | `solicitudes.test.js` › RN07 |
| RN08 Entregar solo autorizadas; recibir solo entregadas | `prestamos.test.js` › RN08, RN09 |
| RN09 Cambios de estado de los equipos | `prestamos.test.js` › RN09 (2 pruebas) |
| RN10 Daño en devolución abre reporte | `prestamos.test.js` › RN10 |
| RN11 Dañados no se prestan; resolución | `danos.test.js` › RN11 (2 pruebas) |
| RN12 Cancelación antes de la entrega | `solicitudes.test.js` › RN12 |
| RN13 Baja lógica, no si está comprometido | `equipos.test.js` › RN13 |
| RN14 Historial de solo lectura | `danos.test.js` › RN14 |
| RN15 Registro siempre como Alumno | `auth.test.js` › RN15 |
| RN16 Usuarios inactivos; el admin no se desactiva | `auth.test.js` › RN16, `usuarios.test.js` › RN16 |

## Guion de demostración (10 minutos)

1. `npm run db:up`, `npm run db:setup`, `npm run dev`.
2. **Alumno** (alumno2@labcontrol.edu): Catálogo → elegir fechas de hoy a pasado mañana → la columna "En esas fechas" muestra LAP-003 como no disponible porque está prestado → seleccionar LAP-001 y CAB-002 → enviar la solicitud al Dr. Jorge Ramírez.
3. **Docente** (docente@labcontrol.edu): Autorizaciones → autorizar la solicitud.
4. **Encargado** (encargado@labcontrol.edu): Entregas y devoluciones → Registrar entrega. Luego Préstamos activos → Registrar devolución marcando CAB-002 como dañado.
5. **Encargado**: Equipos dañados → aparece el reporte con origen "Devolución de #…" → Resolver como reparado.
6. **Alumno**: abrir la solicitud y mostrar el seguimiento completo.
7. **Administrador** (admin@labcontrol.edu): Panel, Inventario (alta de un equipo), Usuarios (crear un docente) e Historial filtrado por equipo.
8. Permisos: como alumno escribir `/usuarios` en la URL; en Postman ejecutar la carpeta "4. Permisos".
9. Terminal: `npm test` (52 pruebas en verde).

## Capturas

| # | Pantalla |
|---|----------|
| 01 | ![Login](capturas/01-login.png) |
| 02 | ![Panel alumno](capturas/02-panel-alumno.png) |
| 03 | ![Catálogo con disponibilidad](capturas/03-catalogo-disponibilidad.png) |
| 04 | ![Nueva solicitud](capturas/04-nueva-solicitud.png) |
| 05 | ![Solicitud enviada](capturas/05-solicitud-enviada.png) |
| 06 | ![Autorizaciones del docente](capturas/06-autorizaciones-docente.png) |
| 07 | ![Panel encargado](capturas/07-panel-encargado.png) |
| 08 | ![Por entregar](capturas/08-por-entregar.png) |
| 09 | ![Devolución](capturas/09-devolucion.png) |
| 10 | ![Daños](capturas/10-danos.png) |
| 11 | ![Seguimiento del alumno](capturas/11-seguimiento-alumno.png) |
| 12 | ![Panel admin](capturas/12-panel-admin.png) |
| 13 | ![Inventario](capturas/13-inventario.png) |
| 14 | ![Usuarios](capturas/14-usuarios.png) |
| 15 | ![Historial](capturas/15-historial.png) |

## Docker

Docker se usa solo para la base de datos. Resuelve que todos los integrantes tengan la misma versión de PostgreSQL con el mismo usuario, contraseña y bases, sin instalarlo a mano. Para demostrarlo: `docker compose up -d db`, `docker ps` (se ve `labcontrol-db`) y `npm run db:setup`. Kubernetes no se usa (ver la justificación en `PROPUESTA_ARQUITECTURA.MD`).
