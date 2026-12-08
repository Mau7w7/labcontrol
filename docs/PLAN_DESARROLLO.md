# Plan de desarrollo: LabControl

> Fase 5 del Proyecto Integrador. Plan aprobado antes de modificar código. El orden es: base de datos y backend, después frontend y al final integración y pruebas. Cada tarea es pequeña, verificable y termina con un commit y un informe en `docs/informes/`.

## Resumen

| ID | Tarea | Depende de | Commit |
|----|-------|-----------|--------|
| T01 | Configuración del proyecto | – | `chore: configuración inicial del proyecto` |
| T02 | Base de datos: modelo, migración y datos semilla | T01 | `feat(db): modelo de datos, migración inicial y seed` |
| T03 | Autenticación, roles y usuarios | T02 | `feat(auth): registro, login JWT, roles y gestión de usuarios` |
| T04 | Catálogo, inventario y disponibilidad | T03 | `feat(equipos): catálogo, inventario y disponibilidad` |
| T05 | Solicitudes y autorización | T04 | `feat(solicitudes): solicitud, cancelación y autorización` |
| T06 | Entregas y devoluciones | T05 | `feat(prestamos): entregas y devoluciones` |
| T07 | Daños, historial y panel | T06 | `feat(danos): control de daños, historial y panel` |
| T08 | Frontend base: estructura, sesión y layout | T03 | `feat(frontend): base, sesión y navegación por rol` |
| T09 | Frontend: pantallas por módulo | T04–T08 | `feat(frontend): pantallas de catálogo, préstamos, daños y administración` |
| T10 | Integración frontend–backend | T09 | `feat(integracion): proxy, build único y manejo de errores` |
| T11 | Pruebas automatizadas y colección Postman | T03–T07 | `test: pruebas de API y colección Postman` |
| T12 | Documentación final y manual de instalación | T10–T11 | `docs: README, informes y guía de validación` |

## Fase 1: Base de datos y backend

### T01. Configuración del proyecto
- **Descripción:** crear la estructura de carpetas del monorepo (`backend/`, `frontend/`, `docs/`, `postman/`), `package.json` raíz y del backend, servidor Express mínimo con `GET /api/health`, variables de entorno y Docker Compose para PostgreSQL.
- **Archivos:** `package.json`, `docker-compose.yml`, `.gitignore`, `backend/package.json`, `backend/.env.example`, `backend/src/app.js`, `backend/src/server.js`, `backend/src/config/env.js`, `backend/src/middlewares/errorHandler.js`, `backend/src/utils/AppError.js`.
- **Dependencias:** ninguna.
- **Resultado esperado:** `npm run dev` en `backend/` levanta el servidor en el puerto 3000.
- **Criterio de terminado:** `GET /api/health` responde `200 { status: "ok" }`; `.env` no aparece en `git status`.
- **Pruebas:** petición manual en Postman/navegador a `/api/health`.

### T02. Base de datos
- **Descripción:** definir en `schema.prisma` los modelos `Usuario`, `Categoria`, `Laboratorio`, `Equipo`, `Solicitud`, `SolicitudEquipo`, `ReporteDano` y `Movimiento` con sus enums; crear la migración inicial y un `seed.js` con usuarios de cada rol, categorías, laboratorios y equipos de ejemplo.
- **Archivos:** `backend/prisma/schema.prisma`, `backend/prisma/migrations/*`, `backend/prisma/seed.js`, `backend/src/lib/prisma.js`.
- **Dependencias:** T01.
- **Resultado esperado:** la base de datos tiene las tablas y datos de prueba.
- **Criterio de terminado:** `npx prisma migrate dev` y `npm run db:seed` terminan sin errores; Prisma Studio muestra los datos.
- **Pruebas:** abrir `npx prisma studio` y revisar las tablas.

### T03. Autenticación, roles y usuarios
- **Descripción:** registro de alumnos, login con JWT, `GET /api/auth/me`, middlewares `authenticate` y `authorize(...roles)`, validación con Zod y CRUD de usuarios para el administrador (RN15, RN16).
- **Archivos:** `backend/src/middlewares/auth.js`, `backend/src/middlewares/validate.js`, `backend/src/modules/auth/*`, `backend/src/modules/usuarios/*`.
- **Dependencias:** T02.
- **Resultado esperado:** cada rol inicia sesión y solo accede a lo que le corresponde.
- **Criterio de terminado:** sin token → 401; rol incorrecto → 403; el registro siempre crea Alumno; usuario inactivo no entra.
- **Pruebas:** `tests/auth.test.js`, `tests/usuarios.test.js` y peticiones en Postman.

### T04. Catálogo, inventario y disponibilidad
- **Descripción:** CRUD de categorías y laboratorios; listado de equipos con filtros; alta, edición y baja lógica de equipos (RN13); consulta de disponibilidad por rango de fechas (RN05).
- **Archivos:** `backend/src/modules/catalogo/*`, `backend/src/modules/equipos/*`, `backend/src/utils/historial.js`.
- **Dependencias:** T03.
- **Resultado esperado:** todos los roles consultan el catálogo; solo el administrador lo modifica.
- **Criterio de terminado:** filtros funcionan; no se puede dar de baja un equipo prestado; la disponibilidad detecta traslapes.
- **Pruebas:** `tests/equipos.test.js`.

### T05. Solicitudes y autorización
- **Descripción:** crear solicitud (RN01–RN05), listar según rol, ver detalle con control de propiedad, cancelar (RN12), autorizar con revalidación (RN06, RN07) y rechazar con motivo.
- **Archivos:** `backend/src/modules/solicitudes/*`.
- **Dependencias:** T04.
- **Resultado esperado:** el flujo PENDIENTE → AUTORIZADA/RECHAZADA/CANCELADA funciona con historial.
- **Criterio de terminado:** un alumno no ve solicitudes ajenas; un docente no autoriza solicitudes de otro docente; se respetan los límites de equipos, días y solicitudes activas.
- **Pruebas:** `tests/solicitudes.test.js`.

### T06. Entregas y devoluciones
- **Descripción:** registrar entrega (AUTORIZADA → ENTREGADA, equipos a PRESTADO) y devolución con condición por equipo (ENTREGADA → DEVUELTA, equipos a DISPONIBLE o DAÑADO, reporte automático) en transacciones (RN08–RN10); listar préstamos activos y atrasados.
- **Archivos:** `backend/src/modules/prestamos/*`.
- **Dependencias:** T05.
- **Resultado esperado:** el ciclo completo de préstamo queda registrado.
- **Criterio de terminado:** no se entrega una solicitud no autorizada; la devolución con daño crea el reporte y bloquea el equipo.
- **Pruebas:** `tests/prestamos.test.js`.

### T07. Daños, historial y panel
- **Descripción:** reportar daño de un equipo disponible, listar reportes, resolver (reparado → DISPONIBLE, irreparable → BAJA) (RN11); consulta del historial con filtros (RN14); indicadores por rol.
- **Archivos:** `backend/src/modules/danos/*`, `backend/src/modules/historial/*`, `backend/src/modules/panel/*`.
- **Dependencias:** T06.
- **Resultado esperado:** trazabilidad completa de cada equipo.
- **Criterio de terminado:** el historial de un equipo muestra alta, préstamos, daños y resolución en orden.
- **Pruebas:** `tests/danos.test.js`.

## Fase 2: Frontend

### T08. Frontend base
- **Descripción:** proyecto Vite + React, cliente HTTP con token, contexto de sesión, rutas protegidas por rol, layout con menú según rol, pantallas de login y registro.
- **Archivos:** `frontend/package.json`, `frontend/vite.config.js`, `frontend/index.html`, `frontend/src/main.jsx`, `frontend/src/App.jsx`, `frontend/src/api/client.js`, `frontend/src/context/AuthContext.jsx`, `frontend/src/components/*`, `frontend/src/pages/Login.jsx`, `frontend/src/pages/Registro.jsx`, `frontend/src/styles.css`.
- **Dependencias:** T03.
- **Resultado esperado:** un usuario inicia sesión y ve el menú de su rol.
- **Criterio de terminado:** recargar la página conserva la sesión; una ruta de otro rol redirige al inicio.
- **Pruebas:** manuales con los 4 usuarios semilla.

### T09. Pantallas por módulo
- **Descripción:** Panel, Catálogo (con disponibilidad y "agregar a solicitud"), Nueva solicitud, Mis solicitudes, Autorizaciones, Préstamos (entregar/recibir), Daños, Inventario, Usuarios e Historial.
- **Archivos:** `frontend/src/pages/*.jsx`, `frontend/src/components/*`.
- **Dependencias:** T04–T08.
- **Resultado esperado:** cada actor completa sus operaciones desde la interfaz.
- **Criterio de terminado:** el flujo completo (solicitar → autorizar → entregar → devolver con daño → resolver) se hace sin Postman.
- **Pruebas:** recorrido manual descrito en `docs/PRUEBAS_Y_VALIDACION.md`.

## Fase 3: Integración y pruebas

### T10. Integración frontend–backend
- **Descripción:** proxy de Vite a `/api`, script raíz `npm run dev` que levanta ambos, el backend sirve `frontend/dist` en producción, manejo uniforme de errores (mensaje del backend mostrado en la interfaz, sesión expirada → login).
- **Archivos:** `package.json` (raíz), `frontend/vite.config.js`, `backend/src/app.js`, `frontend/src/api/client.js`.
- **Dependencias:** T09.
- **Resultado esperado:** la aplicación se usa desde un solo comando.
- **Criterio de terminado:** `npm run dev` en la raíz levanta todo; `npm run build && npm start` sirve la app en `http://localhost:3000`.
- **Pruebas:** recorrido manual completo.

### T11. Pruebas automatizadas y Postman
- **Descripción:** suite Vitest + Supertest contra `labcontrol_test` que cubre reglas de negocio y permisos; colección Postman con variables y scripts que guardan el token.
- **Archivos:** `backend/tests/*`, `backend/vitest.config.js`, `postman/LabControl.postman_collection.json`.
- **Dependencias:** T03–T07.
- **Resultado esperado:** `npm test` pasa en verde.
- **Criterio de terminado:** todas las pruebas pasan; la colección corre de principio a fin.
- **Pruebas:** `npm test`.

### T12. Documentación final
- **Descripción:** README con manual de instalación, informes de ejecución de cada tarea, guía de validación (fase 8), guía de Git/GitHub (fase 7) y bitácora de interacciones con Cline.
- **Archivos:** `README.md`, `docs/informes/*`, `docs/PRUEBAS_Y_VALIDACION.md`, `docs/GUIA_GIT_GITHUB.md`, `docs/INTERACCIONES_CLINE.md`.
- **Dependencias:** T10–T11.
- **Resultado esperado:** otra persona puede instalar y probar el sistema solo con el README.
- **Criterio de terminado:** una instalación limpia siguiendo el README funciona.

## Revisión del plan (checklist de la fase 5)

- [x] Corresponde a la arquitectura aprobada (monolito modular por capas, sin microservicios).
- [x] No hay tareas innecesarias (sin Kubernetes, sin notificaciones).
- [x] Las tareas son pequeñas y cada una tiene criterio de terminado verificable.
- [x] Frontend y backend tienen estrategia de integración (T10: proxy, build único, errores).
- [x] Las pruebas están contempladas en cada tarea y en T11.
