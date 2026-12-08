# Matriz de actores y responsabilidades: LabControl

> Fase 2 del Proyecto Integrador. Se construyó a partir del análisis del problema y se revisó con las preguntas de "gobernanza del agente" del curso (sección 5).

## 1. Actores

| Actor | Tipo | Descripción | Responsabilidades |
|-------|------|-------------|-------------------|
| Alumno | Principal | Estudiante inscrito que usa equipos para prácticas o proyectos. | Solicitar préstamos, consultar y cancelar sus solicitudes, consultar el catálogo y la disponibilidad. |
| Docente | Principal | Profesor responsable de la actividad académica del alumno. | Autorizar o rechazar las solicitudes que los alumnos le dirigen. |
| Encargado de laboratorio | Principal | Personal que custodia físicamente los equipos. | Entregar y recibir equipos, registrar su condición, reportar y resolver daños. |
| Administrador | Principal | Responsable del sistema y del inventario. | Gestionar inventario, categorías, laboratorios y usuarios; supervisar todo. |
| Visitante (sin sesión) | Secundario | Persona que aún no inicia sesión. | Registrarse como alumno e iniciar sesión. |
| Sistema | Secundario | Procesos automáticos de la aplicación. | Validar reglas de negocio, calcular disponibilidad y atrasos, registrar el historial. |

## 2. Operaciones y permisos por actor

| Operación | Alumno | Docente | Encargado | Administrador |
|-----------|:------:|:-------:|:---------:|:-------------:|
| Registrarse (solo como alumno) | Sí (sin sesión) | No | No | No |
| Iniciar sesión / ver perfil | Sí | Sí | Sí | Sí |
| Ver catálogo y disponibilidad | Sí | Sí | Sí | Sí |
| Crear solicitud de préstamo | Sí | No | No | No |
| Ver solicitudes | Solo propias | Solo dirigidas a él | Todas | Todas |
| Cancelar solicitud | Solo propias, antes de entrega | No | No | No |
| Autorizar / rechazar solicitud | No | Solo dirigidas a él | No | No |
| Registrar entrega | No | No | Sí | Sí |
| Registrar devolución | No | No | Sí | Sí |
| Reportar daño | No | No | Sí | Sí |
| Resolver daño (reparado / baja) | No | No | Sí | Sí |
| Alta y edición de equipos | No | No | No | Sí |
| Baja de equipos | No | No | No | Sí |
| Gestionar categorías y laboratorios | No | No | No | Sí |
| Gestionar usuarios y roles | No | No | No | Sí |
| Consultar historial de movimientos | No | No | Sí | Sí |
| Panel de indicadores | Propio | Propio | Operativo | General |

## 3. Matriz actores y módulos funcionales

Leyenda: **C** crear, **L** leer, **A** actualizar, **B** baja lógica, **–** sin acceso.

| Módulo | Alumno | Docente | Encargado | Administrador |
|--------|:------:|:-------:|:---------:|:-------------:|
| Autenticación | C (registro), L | L | L | L |
| Usuarios | L (propio) | L (propio) | L (propio) | C L A B |
| Catálogo (categorías y laboratorios) | L | L | L | C L A B |
| Equipos | L | L | L | C L A B |
| Disponibilidad | L | L | L | L |
| Solicitudes | C L A (cancelar) | L A (autorizar/rechazar) | L | L |
| Entregas y devoluciones | – | – | C L | C L |
| Daños | – | – | C L A | C L A |
| Historial | – | – | L | L |
| Panel | L | L | L | L |

## 4. Conflictos de permisos y responsabilidades detectados (y cómo se resolvieron)

Preguntas de gobernanza que el curso pide revisar, adaptadas a LabControl:

| Pregunta | Decisión del equipo |
|----------|---------------------|
| ¿Faltan actores? | Se agregó el **Visitante** (registro) y el **Sistema** (validaciones e historial). Se valoró un actor "Coordinador", pero se descartó: el Administrador cubre la supervisión. |
| ¿Existen responsabilidades duplicadas? | Encargado y Administrador comparten entregas, devoluciones y daños. Se acepta de forma intencional para que el administrador cubra ausencias del encargado. El inventario (alta, edición y baja) es exclusivo del Administrador para tener un único responsable. |
| ¿Un alumno puede ver o modificar la solicitud de otro alumno? | **No.** El backend filtra por `alumnoId` del token y responde 403 si intenta acceder a una ajena. |
| ¿Un docente puede autorizar cualquier solicitud? | **No.** Solo las que el alumno le dirigió (`docenteId`). Esto evita que un docente autorice préstamos de grupos que no atiende. |
| ¿Quién puede cerrar (terminar) un préstamo? | Solo el **Encargado** o el **Administrador**, al registrar la devolución. El alumno no puede marcar un préstamo como devuelto. |
| ¿Quién decide que un equipo está dañado? | El Encargado al recibirlo o al revisarlo. El alumno no puede marcar daños; puede mencionarlos en observaciones verbales al encargado. |
| ¿Qué operaciones requieren autorización? | Todo préstamo requiere autorización del docente antes de la entrega. Dar de baja un equipo requiere rol Administrador y que el equipo no esté prestado ni comprometido. |
| ¿El docente puede pedir equipos? | No en la versión 1.0 (el problema solo menciona solicitudes de alumnos). Queda como extensión. |
| ¿Un administrador puede quitarse su propio rol? | No, para evitar dejar el sistema sin administrador. |
| ¿Se puede borrar el historial? | No. Es de solo lectura para todos los roles. |
| ¿El encargado puede editar el inventario? | No en v1.0. Puede cambiar el estado de un equipo solo a través de entregas, devoluciones y daños, que quedan registrados en el historial. |
