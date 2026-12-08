# LabControl

Aplicación web para administrar el inventario y controlar el préstamo de laptops, proyectores, cables, herramientas y otros recursos de los laboratorios universitarios.

Proyecto Integrador · Desarrollo de aplicaciones para internet Avanzado III · Universidad Bancaria de México.

| Actor | Qué hace en el sistema |
|-------|------------------------|
| Alumno | Consulta el catálogo y la disponibilidad, solicita préstamos, consulta y cancela sus solicitudes. |
| Docente | Autoriza o rechaza (con motivo) las solicitudes que le dirigen sus alumnos. |
| Encargado de laboratorio | Entrega y recibe equipos, registra su condición, reporta y resuelve daños, consulta el historial. |
| Administrador | Gestiona inventario, categorías, laboratorios y usuarios; ve todo lo anterior. |

**Funcionalidades:** catálogo de equipos, consulta de disponibilidad por fechas, solicitud y autorización de préstamos, registro de entregas y devoluciones, control de equipos dañados, historial de movimientos y panel de indicadores por rol.

## Stack

Node.js 22+ · Express 5 · Prisma 6 · PostgreSQL 16 · React 19 + Vite · JWT · Zod · Vitest + Supertest · Postman · Docker Compose (solo base de datos). La justificación está en [docs/PROPUESTA_STACK.MD](docs/PROPUESTA_STACK.MD).

Arquitectura: monolito modular por capas (cliente React + API REST). Ver [docs/PROPUESTA_ARQUITECTURA.MD](docs/PROPUESTA_ARQUITECTURA.MD).

## Manual de instalación

### 1. Requisitos

- [Node.js](https://nodejs.org) 22 LTS o superior (`node -v` debe mostrar v22.12 o mayor).
- PostgreSQL 16, de una de estas dos formas:
  - **Opción A (recomendada):** [Docker Desktop](https://www.docker.com/products/docker-desktop/).
  - **Opción B:** PostgreSQL instalado en tu equipo ([descarga](https://www.postgresql.org/download/)).
- Git y VS Code (con la extensión Cline, para el curso).

### 2. Clonar e instalar dependencias

```bash
git clone <url-del-repositorio> labcontrol
cd labcontrol
npm run install:all
```

`install:all` instala las dependencias de la raíz, del backend y del frontend.

### 3. Levantar la base de datos

**Opción A, con Docker:**

```bash
npm run db:up
```

Crea un contenedor `labcontrol-db` con el usuario `labcontrol`, la contraseña `labcontrol` y las bases `labcontrol` (desarrollo) y `labcontrol_test` (pruebas).

**Opción B, PostgreSQL local:** abre `psql` (o pgAdmin) como el usuario `postgres` y ejecuta:

```sql
CREATE USER labcontrol WITH PASSWORD 'labcontrol' CREATEDB;
CREATE DATABASE labcontrol OWNER labcontrol;
CREATE DATABASE labcontrol_test OWNER labcontrol;
```

### 4. Configurar variables de entorno

```bash
# Windows (PowerShell):  copy backend\.env.example backend\.env
cp backend/.env.example backend/.env
```

Revisa `backend/.env`. Si usaste otro usuario o contraseña de PostgreSQL, ajusta `DATABASE_URL` y `DATABASE_URL_TEST`. Cambia `JWT_SECRET` por una cadena larga y aleatoria. **El archivo `.env` nunca se sube a Git** (está en `.gitignore`).

### 5. Crear tablas y datos de prueba

```bash
npm run db:setup
```

Aplica las migraciones de Prisma y carga los datos semilla: 15 equipos, 5 categorías, 3 laboratorios, un préstamo en curso, una solicitud pendiente y un equipo dañado.

### 6. Ejecutar en modo desarrollo

```bash
npm run dev
```

- Frontend: http://localhost:5173
- API: http://localhost:3000/api/health

### 7. Cuentas de prueba

Contraseña para todas: `LabControl123` (en la pantalla de login hay botones que las rellenan).

| Rol | Correo |
|-----|--------|
| Administrador | admin@labcontrol.edu |
| Encargado | encargado@labcontrol.edu |
| Docente | docente@labcontrol.edu |
| Docente | docente2@labcontrol.edu |
| Alumno | alumno@labcontrol.edu |
| Alumno | alumno2@labcontrol.edu |

### 8. Modo "producción" (un solo puerto, para la demostración)

```bash
npm run build   # compila el frontend en frontend/dist
npm start       # el backend sirve la API y el frontend en http://localhost:3000
```

## Pruebas

```bash
npm test
```

Ejecuta 52 pruebas automatizadas (Vitest + Supertest) contra la base `labcontrol_test`, que se vacía al inicio de cada archivo. Cubren las reglas de negocio RN01 a RN16 y los permisos por rol.

**Postman:** importa [postman/LabControl.postman_collection.json](postman/LabControl.postman_collection.json) y ejecuta la colección completa con el backend encendido (36 peticiones, 51 aserciones). Desde terminal: `npx newman run postman/LabControl.postman_collection.json`.

La guía de validación de la fase 8 está en [docs/PRUEBAS_Y_VALIDACION.md](docs/PRUEBAS_Y_VALIDACION.md).

## Scripts útiles

| Comando | Qué hace |
|---------|----------|
| `npm run dev` | Backend y frontend en modo desarrollo. |
| `npm test` | Pruebas automatizadas del backend. |
| `npm run db:up` | Levanta PostgreSQL con Docker. |
| `npm run db:setup` | Migraciones + datos semilla. |
| `npm run db:studio --prefix backend` | Abre Prisma Studio para ver las tablas. |
| `npm run db:reset --prefix backend` | **Borra** la base de desarrollo y la vuelve a crear con el seed. |

## Estructura

```
labcontrol/
├── backend/
│   ├── prisma/            schema.prisma, migraciones y seed
│   ├── src/
│   │   ├── config/        variables de entorno
│   │   ├── middlewares/   auth (JWT y roles), validación, errores
│   │   ├── modules/       auth, usuarios, catalogo, equipos, solicitudes,
│   │   │                  prestamos, danos, historial, panel
│   │   │                  (cada uno: routes → controller → service)
│   │   └── utils/
│   └── tests/             pruebas Vitest + Supertest
├── frontend/
│   └── src/               api, context, components, pages
├── docs/                  documentación del proyecto integrador
├── postman/               colección de Postman
└── docker-compose.yml     PostgreSQL para desarrollo
```

## API (resumen)

| Método y ruta | Roles |
|---------------|-------|
| `POST /api/auth/registro`, `POST /api/auth/login`, `GET /api/auth/me` | Público / todos |
| `GET /api/equipos`, `GET /api/equipos/:id`, `GET /api/equipos/:id/disponibilidad` | Todos |
| `POST /api/equipos`, `PATCH /api/equipos/:id`, `POST /api/equipos/:id/baja` | Admin |
| `GET/POST/PATCH/DELETE /api/categorias`, `/api/laboratorios` | Lectura: todos · Escritura: Admin |
| `GET /api/solicitudes`, `GET /api/solicitudes/:id` | Todos (filtrado por propiedad) |
| `POST /api/solicitudes`, `POST /api/solicitudes/:id/cancelar` | Alumno |
| `POST /api/solicitudes/:id/autorizar`, `POST /api/solicitudes/:id/rechazar` | Docente asignado |
| `GET /api/prestamos/por-entregar`, `GET /api/prestamos/activos` | Encargado, Admin |
| `POST /api/prestamos/:id/entrega`, `POST /api/prestamos/:id/devolucion` | Encargado, Admin |
| `GET/POST /api/danos`, `POST /api/danos/:id/resolver` | Encargado, Admin |
| `GET /api/historial` | Encargado, Admin |
| `GET /api/usuarios`, `POST /api/usuarios`, `PATCH /api/usuarios/:id` | Admin |
| `GET /api/usuarios/docentes`, `GET /api/panel` | Todos |

## Documentación del proyecto integrador

| # | Evidencia | Archivo |
|---|-----------|---------|
| 1 | Interacciones con Cline | [docs/INTERACCIONES_CLINE.md](docs/INTERACCIONES_CLINE.md) |
| 2 | Matriz de actores | [docs/matriz_actores.md](docs/matriz_actores.md) |
| 3 | Análisis del problema | [docs/01_ANALISIS_PROBLEMA.md](docs/01_ANALISIS_PROBLEMA.md) |
| 4 | Arquitectura | [docs/PROPUESTA_ARQUITECTURA.MD](docs/PROPUESTA_ARQUITECTURA.MD) |
| 5 | Stack tecnológico | [docs/PROPUESTA_STACK.MD](docs/PROPUESTA_STACK.MD) |
| 6 | Plan de actuación | [docs/PLAN_DESARROLLO.md](docs/PLAN_DESARROLLO.md) |
| 7 | Informes de ejecución | [docs/informes/](docs/informes/) |
| 8 | Repositorio y uso de Git | [docs/GUIA_GIT_GITHUB.md](docs/GUIA_GIT_GITHUB.md) |
| 9 | Aplicación funcional y validación | [docs/PRUEBAS_Y_VALIDACION.md](docs/PRUEBAS_Y_VALIDACION.md), [docs/capturas/](docs/capturas/) |
| 10 | Manual de instalación | Este README |

## Solución de problemas

| Problema | Solución |
|----------|----------|
| `Falta la variable de entorno DATABASE_URL` | No copiaste `backend/.env.example` como `backend/.env`. |
| `Can't reach database server at localhost:5432` | PostgreSQL no está encendido: `npm run db:up` o inicia el servicio local. |
| `P1000: Authentication failed` | El usuario o contraseña de `DATABASE_URL` no coinciden con tu PostgreSQL. |
| El puerto 5432 ya está ocupado | Tienes otro PostgreSQL encendido: usa ese (opción B) o cambia el puerto en `docker-compose.yml` y en `.env`. |
| `npm test` falla con "database labcontrol_test does not exist" | Crea la base de pruebas (paso 3, opción B). |
| La pantalla dice "No se pudo conectar con el servidor" | El backend no está encendido; usa `npm run dev` en la raíz. |
