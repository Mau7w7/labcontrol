# Análisis del problema: LabControl

> Fase 1 del Proyecto Integrador (Avanzado III, UBM). Documento revisado y aprobado por el equipo antes de diseñar la solución.

## 1. Descripción formal del problema

En los laboratorios de la universidad se prestan laptops, proyectores, cables, herramientas y otros recursos a alumnos para prácticas, exposiciones y proyectos. Actualmente el control se lleva en libretas, hojas de cálculo o de palabra. Esto provoca que:

- No se sepa con certeza qué equipos existen, dónde están ni en qué condición se encuentran.
- El alumno no pueda saber si un equipo está disponible sin ir físicamente al laboratorio.
- Las autorizaciones del docente se den de forma verbal, sin evidencia de quién autorizó qué.
- No exista registro confiable de quién se llevó un equipo, cuándo lo devolvió y en qué estado.
- Los equipos dañados se sigan prestando o se pierda la trazabilidad de quién los reportó y cómo se resolvió.
- Sea imposible reconstruir el historial de un equipo ante una pérdida o un daño.

## 2. Objetivo general

Desarrollar una aplicación web, **LabControl**, que centralice el inventario de los laboratorios y controle el ciclo completo de préstamo de equipos (solicitud, autorización, entrega, devolución y daños), con trazabilidad de cada movimiento y permisos diferenciados por rol.

## 3. Objetivos específicos

1. Mantener un catálogo de equipos clasificado por categoría y laboratorio, con su estado actual.
2. Permitir consultar la disponibilidad de un equipo para un rango de fechas.
3. Permitir que el alumno solicite préstamos y consulte el estado de sus solicitudes.
4. Permitir que el docente autorice o rechace, con motivo, las solicitudes que le fueron dirigidas.
5. Registrar la entrega y la devolución de equipos por parte del encargado de laboratorio, incluyendo la condición del equipo al regresar.
6. Controlar los equipos dañados: reporte, seguimiento y resolución (reparado o dado de baja).
7. Guardar un historial inmutable de movimientos por equipo y por solicitud.
8. Permitir al administrador gestionar inventario, categorías, laboratorios y usuarios.

## 4. Alcance inicial

**Incluye (versión 1.0):**

- Registro de alumnos e inicio de sesión para todos los roles (JWT).
- Gestión de usuarios y roles por el administrador.
- Catálogo, categorías y laboratorios.
- Consulta de disponibilidad por fechas.
- Solicitud, autorización/rechazo, cancelación, entrega y devolución de préstamos.
- Reportes de daño y su resolución.
- Historial de movimientos y panel de indicadores básico por rol.

**Fuera del alcance (posibles extensiones):**

- Notificaciones por correo o push.
- Lectura de códigos QR o de barras.
- Sanciones o multas automáticas.
- Integración con el sistema escolar de la universidad (SSO, matrícula oficial).
- Despliegue en Kubernetes.

## 5. Requerimientos funcionales

| ID | Requerimiento | Actor principal |
|----|---------------|-----------------|
| RF01 | Registrarse como alumno con nombre, matrícula, correo y contraseña. | Alumno |
| RF02 | Iniciar y cerrar sesión. | Todos |
| RF03 | Consultar el catálogo de equipos con filtros por categoría, laboratorio, estado y texto. | Todos |
| RF04 | Consultar la disponibilidad de un equipo en un rango de fechas. | Todos |
| RF05 | Crear una solicitud de préstamo con uno o más equipos, fechas, motivo y docente que autoriza. | Alumno |
| RF06 | Consultar las solicitudes propias y su estado. | Alumno |
| RF07 | Cancelar una solicitud propia que aún no ha sido entregada. | Alumno |
| RF08 | Consultar las solicitudes pendientes dirigidas al docente. | Docente |
| RF09 | Autorizar o rechazar (con motivo) una solicitud. | Docente |
| RF10 | Registrar la entrega de los equipos de una solicitud autorizada. | Encargado |
| RF11 | Registrar la devolución indicando la condición de cada equipo (bueno o dañado). | Encargado |
| RF12 | Consultar préstamos activos y atrasados. | Encargado, Administrador |
| RF13 | Reportar un equipo dañado y dar seguimiento al reporte. | Encargado, Administrador |
| RF14 | Resolver un reporte de daño: equipo reparado (disponible) o dado de baja. | Encargado, Administrador |
| RF15 | Alta, edición y baja lógica de equipos. | Administrador |
| RF16 | Gestión de categorías y laboratorios. | Administrador |
| RF17 | Alta, edición, cambio de rol y activación/desactivación de usuarios. | Administrador |
| RF18 | Consultar el historial de movimientos por equipo, solicitud o usuario. | Encargado, Administrador |
| RF19 | Ver un panel de indicadores según el rol. | Todos |

## 6. Requerimientos no funcionales

| ID | Requerimiento |
|----|---------------|
| RNF01 | **Seguridad:** contraseñas cifradas con bcrypt; autenticación con JWT con expiración; autorización por rol en cada endpoint del backend (no solo en la interfaz). |
| RNF02 | **Privacidad:** un alumno solo puede ver sus propias solicitudes; las credenciales nunca se suben al repositorio (`.env` ignorado por Git). |
| RNF03 | **Usabilidad:** interfaz en español, responsiva, con mensajes de error claros. |
| RNF04 | **Rendimiento:** las consultas del catálogo y listados responden en menos de 1 s con cientos de equipos. |
| RNF05 | **Integridad:** las operaciones que cambian varios registros (entrega, devolución) se ejecutan en una transacción. |
| RNF06 | **Trazabilidad:** todo cambio de estado relevante genera un movimiento en el historial, que no se puede editar ni borrar. |
| RNF07 | **Mantenibilidad:** código organizado por módulos y capas, con validación de datos de entrada y pruebas automatizadas. |
| RNF08 | **Portabilidad:** el sistema se instala en Windows, macOS o Linux con Node.js y PostgreSQL (o Docker). |

## 7. Reglas de negocio

| ID | Regla |
|----|-------|
| RN01 | Solo los usuarios con rol **Alumno** pueden crear solicitudes de préstamo. |
| RN02 | Una solicitud incluye de 1 a 3 equipos, dura como máximo 7 días y no puede iniciar en el pasado. |
| RN03 | Un alumno puede tener como máximo 2 solicitudes activas (pendiente, autorizada o entregada). |
| RN04 | Un alumno con un préstamo vencido sin devolver no puede crear nuevas solicitudes. |
| RN05 | Solo se pueden solicitar equipos en estado **Disponible** y que no estén comprometidos (autorizados o entregados) en un rango de fechas que se traslape. |
| RN06 | Solo el docente al que se dirigió la solicitud puede autorizarla o rechazarla, y solo mientras está **Pendiente**. El rechazo exige un motivo. |
| RN07 | Al autorizar se vuelve a verificar la disponibilidad, porque otra solicitud pudo haberse autorizado antes. |
| RN08 | El encargado solo entrega solicitudes **Autorizadas** y solo recibe solicitudes **Entregadas**. |
| RN09 | Al entregar, los equipos pasan a **Prestado**; al devolver, pasan a **Disponible** o a **Dañado** según la condición registrada. |
| RN10 | Un equipo devuelto como dañado genera automáticamente un reporte de daño abierto. |
| RN11 | Un equipo **Dañado** o dado de **Baja** no puede prestarse. Un reporte resuelto deja el equipo en **Disponible** (reparado) o **Baja**. |
| RN12 | El alumno solo puede cancelar sus solicitudes **Pendientes** o **Autorizadas** (antes de la entrega). |
| RN13 | Los equipos no se borran físicamente: se dan de baja. No se puede dar de baja un equipo prestado o comprometido. |
| RN14 | El historial de movimientos es de solo lectura; ningún rol puede editarlo ni borrarlo. |
| RN15 | El registro público siempre crea usuarios con rol Alumno; los demás roles los asigna el administrador. |
| RN16 | Un usuario desactivado no puede iniciar sesión. El administrador no puede desactivarse ni quitarse el rol a sí mismo. |

## 8. Ciclo de vida

```mermaid
stateDiagram-v2
    [*] --> PENDIENTE: Alumno solicita
    PENDIENTE --> AUTORIZADA: Docente autoriza
    PENDIENTE --> RECHAZADA: Docente rechaza (motivo)
    PENDIENTE --> CANCELADA: Alumno cancela
    AUTORIZADA --> CANCELADA: Alumno cancela
    AUTORIZADA --> ENTREGADA: Encargado entrega
    ENTREGADA --> DEVUELTA: Encargado recibe
    RECHAZADA --> [*]
    CANCELADA --> [*]
    DEVUELTA --> [*]
```

```mermaid
stateDiagram-v2
    [*] --> DISPONIBLE: Alta
    DISPONIBLE --> PRESTADO: Entrega
    PRESTADO --> DISPONIBLE: Devolución en buen estado
    PRESTADO --> DANADO: Devolución con daño
    DISPONIBLE --> DANADO: Reporte de daño
    DANADO --> DISPONIBLE: Reparado
    DANADO --> BAJA: Irreparable
    DISPONIBLE --> BAJA: Baja administrativa
```

## 9. Riesgos del proyecto

| Riesgo | Probabilidad | Impacto | Mitigación |
|--------|-------------|---------|------------|
| Tiempo limitado del semestre | Alta | Alto | Arquitectura monolítica modular, desarrollo por módulos pequeños y verificables. |
| Código generado por IA incorrecto o inseguro | Media | Alto | Revisión de cada tarea, pruebas automatizadas y pruebas manuales en Postman. |
| Errores en permisos (un rol hace lo que no debe) | Media | Alto | Autorización en el backend por rol y por propiedad; pruebas específicas de permisos. |
| Dos préstamos del mismo equipo en las mismas fechas | Media | Medio | Validación de traslape al solicitar y al autorizar, y transacciones al entregar. |
| Diferencias de entorno entre integrantes | Media | Medio | `.env.example`, Docker Compose para la base de datos y README detallado. |
| Pérdida de código | Baja | Alto | Git con commits frecuentes y repositorio en GitHub. |
| Fuga de credenciales | Baja | Alto | `.env` en `.gitignore`; secretos solo en variables de entorno. |
