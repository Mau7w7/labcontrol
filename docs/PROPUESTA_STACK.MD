# Propuesta de stack tecnológico: LabControl

> Fase 4 del Proyecto Integrador. Se evaluaron las tecnologías permitidas por el curso y se eligió la combinación más simple de instalar y mantener para un equipo de 1 o 2 personas.

## Evaluación por capa

### Backend: Node.js + Express vs NestJS vs Spring Boot

| Opción | Ventajas | Desventajas |
|--------|----------|-------------|
| **Node.js + Express** | Mínimo, muy documentado, mismo lenguaje (JavaScript) en frontend y backend, arranque rápido. | Hay que decidir uno mismo la estructura de carpetas. |
| NestJS | Estructura por módulos ya definida, TypeScript, inyección de dependencias. | Curva de aprendizaje mayor (decoradores, DI) y más código repetitivo. |
| Spring Boot | Robusto, tipado fuerte, JPA. | Requiere Java + Maven/Gradle; más pesado y otro lenguaje distinto al del frontend. |

**Elegido: Node.js 22+ con Express 5.** Un solo lenguaje en todo el proyecto y la estructura modular la definimos nosotros en la arquitectura.

### Base de datos: PostgreSQL vs MySQL

| Opción | Ventajas | Desventajas |
|--------|----------|-------------|
| **PostgreSQL** | Transacciones sólidas, tipos `enum` nativos, gratuito, excelente soporte en Prisma, imagen Docker oficial. | Instalación en Windows algo más larga que MySQL/XAMPP (se resuelve con Docker). |
| MySQL | Muy común, viene en XAMPP. | Enums y algunas restricciones menos estrictas. |

**Elegido: PostgreSQL 16.** Los préstamos requieren transacciones confiables y los estados se modelan bien con enums. Con el `docker-compose.yml` incluido se levanta con un solo comando.

### ORM: Prisma vs Spring Data JPA

**Elegido: Prisma 6.** Es el ORM indicado por el curso para Node.js: esquema declarativo (`schema.prisma`), migraciones versionadas, cliente con autocompletado y transacciones (`$transaction`). JPA solo aplica si se usara Spring Boot.

### Frontend: React vs Vue vs HTML/CSS/JS

| Opción | Ventajas | Desventajas |
|--------|----------|-------------|
| **React + Vite** | Componentes reutilizables, ecosistema enorme, Vite arranca en segundos. | Hay que elegir router y manejo de estado. |
| Vue | Sintaxis amigable. | Menos material en el curso. |
| HTML/CSS/JS puro | Sin dependencias. | Con 10+ pantallas y 4 roles se vuelve difícil de mantener. |

**Elegido: React 19 + Vite + React Router.** CSS propio (sin frameworks de estilos) para no añadir dependencias.

### Seguridad

- **JWT** (`jsonwebtoken`) firmado con un secreto del `.env`, expira en 8 horas.
- **bcryptjs** para cifrar contraseñas (sin compilación nativa, funciona igual en Windows).
- Middleware `authorize(...roles)` en cada ruta y validación de propiedad en los servicios.
- **Zod** para validar todos los datos de entrada.
- **Helmet** y **CORS** configurado.

### Pruebas

- **Vitest + Supertest**: pruebas automatizadas de la API contra una base de datos de prueba (reglas de negocio y permisos).
- **Postman**: colección incluida en `postman/` para pruebas manuales y demostración.

### Infraestructura

- **Docker Compose** solo para PostgreSQL: resuelve el problema de "en mi máquina sí funciona" con la base de datos, sin obligar a contenerizar todo.
- **Kubernetes: no se usa.** Un solo backend y una base de datos no lo justifican; queda como reto opcional.
- **Git + GitHub** para control de versiones.

## Propuesta final

| Capa | Tecnología | Versión | Función |
|------|-----------|---------|---------|
| Lenguaje | JavaScript (ES Modules) | Node.js 22+ | Mismo lenguaje en cliente y servidor. |
| Servidor | Express | 5.x | API REST. |
| ORM | Prisma | 6.x | Modelo, migraciones y acceso a datos. |
| Base de datos | PostgreSQL | 16 | Persistencia transaccional. |
| Validación | Zod | 4.x | Validación de entradas. |
| Autenticación | jsonwebtoken + bcryptjs | 9.x / 3.x | JWT y cifrado de contraseñas. |
| Frontend | React + Vite | 19 / 8 | SPA por roles. |
| Ruteo cliente | React Router | 7.x | Navegación y rutas protegidas. |
| Pruebas | Vitest + Supertest | 5.x / 7.x | Pruebas automatizadas de la API. |
| Pruebas manuales | Postman | – | Colección de endpoints. |
| Contenedores | Docker Compose | – | Base de datos de desarrollo. |
| Versiones | Git + GitHub | – | Historial y colaboración. |
| IDE / agente | VS Code + Cline | – | Desarrollo asistido por IA. |

## Integración entre tecnologías

```mermaid
sequenceDiagram
    participant U as Navegador (React)
    participant E as Express
    participant M as Middlewares
    participant S as Servicio
    participant P as Prisma
    participant D as PostgreSQL
    U->>E: POST /api/solicitudes (Bearer JWT, JSON)
    E->>M: authenticate → authorize('ALUMNO') → validate(Zod)
    M->>S: crearSolicitud(datos, usuario)
    S->>P: verificar reglas (traslapes, límites)
    P->>D: SELECT ...
    S->>P: $transaction(crear solicitud + historial)
    P->>D: INSERT ...
    S-->>E: solicitud creada
    E-->>U: 201 JSON
```
