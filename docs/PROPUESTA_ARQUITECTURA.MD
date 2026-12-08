# Propuesta y selección de arquitectura: LabControl

> Fase 3 del Proyecto Integrador. Se compararon tres alternativas y se justificó la elegida considerando que somos estudiantes con tiempo limitado.

## Alternativa A. Monolito modular

**Funcionamiento general.** Una sola aplicación backend que contiene todos los módulos (auth, usuarios, equipos, solicitudes, préstamos, daños, historial). Cada módulo tiene su propia carpeta y expone rutas; comparten una sola base de datos y un solo proceso.

**Componentes.** Servidor Express, módulos internos, ORM, base de datos única, frontend SPA.

**Comunicación.** Los módulos se llaman entre sí mediante funciones (en memoria). El frontend se comunica por HTTP/JSON.

| Ventajas | Desventajas |
|----------|-------------|
| Simple de desarrollar, probar y desplegar. | Si crece mucho puede acoplarse. |
| Transacciones ACID entre módulos (entrega + equipos + historial). | Escala como un todo, no por módulo. |
| Un solo repositorio y un solo despliegue. | Un error grave puede tirar todo el proceso. |

**Complejidad:** baja. **Crecimiento:** bueno si se respetan los límites de los módulos; más adelante se puede extraer un módulo a servicio. **Infraestructura:** un servidor Node.js y una base de datos.

## Alternativa B. Cliente-servidor por capas

**Funcionamiento general.** Separación clara entre cliente (SPA en React) y servidor (API REST). El servidor se organiza en capas: rutas → controladores → servicios (reglas de negocio) → acceso a datos (ORM) → base de datos.

**Componentes.** Cliente React, API REST, middlewares (autenticación, autorización, validación, errores), servicios, Prisma, PostgreSQL.

**Comunicación.** HTTP/JSON con token JWT en el encabezado `Authorization`.

| Ventajas | Desventajas |
|----------|-------------|
| Responsabilidades claras por capa; fácil de explicar y de probar. | Algo más de archivos y de código repetitivo. |
| El frontend y el backend se desarrollan y prueban por separado (Postman). | Si las capas no se respetan, la lógica se mezcla en los controladores. |
| Patrón muy documentado; ideal para trabajar con un agente como Cline. | |

**Complejidad:** baja a media. **Crecimiento:** bueno. **Infraestructura:** igual que A.

## Alternativa C. Microservicios

**Funcionamiento general.** Cada dominio es un servicio independiente con su propia base de datos: servicio de usuarios, de inventario, de préstamos y de historial, detrás de un API Gateway.

**Componentes.** API Gateway, 4 o más servicios, 4 bases de datos, mensajería o llamadas HTTP entre servicios, Docker y, probablemente, Kubernetes.

**Comunicación.** HTTP entre servicios o eventos (cola de mensajes).

| Ventajas | Desventajas |
|----------|-------------|
| Escala y se despliega por servicio. | Una entrega toca préstamos, inventario e historial: requeriría transacciones distribuidas (sagas). |
| Aislamiento de fallos. | Mucha infraestructura: gateway, varias BD, orquestación, monitoreo. |
| Equipos grandes pueden trabajar en paralelo. | Muy difícil de terminar y probar en un semestre con 1 o 2 integrantes. |

**Complejidad:** alta. **Crecimiento:** muy alto. **Infraestructura:** varios contenedores, gateway, orquestador.

### Cuestionamiento a la opción de microservicios (pedido por el curso)

- **¿Qué servicios independientes necesitamos realmente?** Ninguno tiene una carga o un ritmo de cambio distinto; el volumen de un laboratorio universitario es bajo (cientos de equipos, decenas de préstamos al día).
- **¿Qué datos administra cada servicio?** Préstamos necesita leer y modificar equipos en la misma operación; separarlos rompe la consistencia.
- **¿Cómo se comunicarán?** Se necesitaría HTTP síncrono o una cola de mensajes, lo que añade puntos de fallo.
- **¿Qué pasa si uno deja de funcionar?** Si cae inventario, no se puede prestar nada: el aislamiento no aporta valor real aquí.
- **¿Necesitamos un API Gateway?** Sí, y sería un componente más que construir y mantener.
- **¿Vale la pena la complejidad?** **No** para este alcance y este tiempo.

## Decisión: monolito modular con arquitectura en capas (A + B)

Se elige combinar A y B: **un único backend organizado por módulos de dominio, y dentro de cada módulo, capas** (rutas, controlador, servicio, validación). El cliente es una SPA separada que consume la API REST.

**Justificación:**

1. Las operaciones clave (entrega, devolución) modifican varias tablas y necesitan transacciones: un monolito las resuelve con una transacción de base de datos.
2. Es la opción que podemos terminar, probar y explicar en el tiempo del curso.
3. Los módulos con límites claros permiten, si algún día se necesita, extraer uno como servicio.
4. Las capas facilitan pedir a Cline tareas pequeñas y verificables (una capa o un módulo a la vez).

## Diagrama de arquitectura

```mermaid
flowchart LR
    subgraph Cliente["Cliente (navegador)"]
        UI["SPA React + Vite<br/>React Router"]
    end

    subgraph Servidor["Backend Node.js + Express (monolito modular)"]
        MW["Middlewares<br/>JWT · Roles · Validación Zod · Errores"]
        subgraph Modulos["Módulos (rutas → controlador → servicio)"]
            AUTH[auth]
            USR[usuarios]
            CAT[catálogo]
            EQ[equipos]
            SOL[solicitudes]
            PRE[préstamos]
            DAN[daños]
            HIS[historial]
            DASH[panel]
        end
        ORM["Prisma ORM"]
    end

    DB[("PostgreSQL")]

    UI -- "HTTP/JSON + Bearer JWT" --> MW
    MW --> Modulos
    Modulos --> ORM
    ORM --> DB
    SOL -. registra .-> HIS
    PRE -. registra .-> HIS
    DAN -. registra .-> HIS
```

## Capas dentro de cada módulo

```mermaid
flowchart TB
    R["*.routes.js<br/>URL, verbo, middlewares de rol"] --> C["*.controller.js<br/>lee req, responde JSON"]
    C --> S["*.service.js<br/>reglas de negocio y transacciones"]
    S --> P["Prisma Client"]
    V["*.schemas.js<br/>validación Zod"] -.-> R
```

## Modelo de datos

```mermaid
erDiagram
    Usuario ||--o{ Solicitud : "solicita (alumno)"
    Usuario ||--o{ Solicitud : "autoriza (docente)"
    Solicitud ||--|{ SolicitudEquipo : contiene
    Equipo ||--o{ SolicitudEquipo : "aparece en"
    Categoria ||--o{ Equipo : clasifica
    Laboratorio ||--o{ Equipo : resguarda
    Equipo ||--o{ ReporteDano : tiene
    Solicitud ||--o{ ReporteDano : "origina"
    Equipo ||--o{ Movimiento : "historial"
    Solicitud ||--o{ Movimiento : "historial"
    Usuario ||--o{ Movimiento : realiza
```

## Despliegue

Para desarrollo: PostgreSQL en Docker (o instalado localmente), backend en el puerto 3000 y frontend Vite en el 5173 con proxy a `/api`. Para la demostración final, el backend puede servir el frontend compilado (`frontend/dist`) desde el mismo puerto. Kubernetes no se usa: no lo justifica el tamaño del sistema y queda como reto opcional.
