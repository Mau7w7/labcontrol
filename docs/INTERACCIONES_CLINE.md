# Interacciones con Cline: prompts, respuestas y correcciones

> **Importante.** El curso pide como evidencia las conversaciones reales con Cline. Este archivo contiene los prompts de cada fase ya adaptados a LabControl y una plantilla para registrar lo que Cline responda. **Las secciones "Respuesta de Cline" y "Correcciones del equipo" deben llenarse con lo que ocurra al ejecutar los prompts**; no inventen respuestas. Como los documentos del proyecto ya existen en `docs/`, la tarea del equipo es comparar lo que propone Cline con ellos, cuestionarlo y anotar en qué coincidió, en qué se equivocó y qué decidieron.

## Preparación de Cline

1. Instala la extensión **Cline** en VS Code y configura el proveedor de modelo (API key o Ollama para consultas sencillas, como indica el curso).
2. Abre la carpeta `labcontrol` en VS Code. Cline lee automáticamente el archivo `.clinerules` de la raíz, que le indica el stack aprobado, las convenciones y que trabaje una tarea a la vez.
3. Usa el modo **Plan** para las fases 1 a 5 (análisis sin código) y el modo **Act** solo en la fase 6, aprobando cada cambio.
4. Para exportar la conversación: en el historial de tareas de Cline abre la tarea y usa **Export** (genera Markdown). Guarda cada exportación en `docs/cline/fase-N.md` y resume aquí.

## Registro por fase

### Fase 1. Identificación del problema

**Prompt:**

> Actúa como un arquitecto de software y analista de sistemas con experiencia en el desarrollo de aplicaciones web empresariales. Vamos a desarrollar una aplicación web denominada LabControl, cuyo propósito es solucionar el siguiente problema: en los laboratorios de nuestra universidad se prestan laptops, proyectores, cables, herramientas y otros recursos, pero el control se lleva en libretas u hojas de cálculo. No se sabe con certeza qué equipos están disponibles, quién autorizó un préstamo, quién tiene cada equipo, cuándo debe devolverlo ni en qué estado regresó. Los actores son: Alumno (solicita préstamos y consulta sus solicitudes), Docente (autoriza solicitudes de alumnos), Encargado de laboratorio (entrega y recibe equipos) y Administrador (gestiona inventario y usuarios). Antes de proponer cualquier solución tecnológica, analiza el problema y genera: descripción formal del problema, objetivo general del sistema, objetivos específicos, alcance inicial del proyecto, requerimientos funcionales, requerimientos no funcionales, reglas de negocio y posibles riesgos del proyecto. No generes código todavía. Necesito revisar y aprobar el análisis antes de continuar.

**Respuesta de Cline:** _(pegar o enlazar `docs/cline/fase-1.md`)_

**Correcciones del equipo:** compárenla con `docs/01_ANALISIS_PROBLEMA.md`. Preguntas útiles para cuestionar la respuesta:
- ¿Definió límites concretos (cuántos equipos por solicitud, cuántos días)? Si no, pídanselos.
- ¿Contempló qué pasa con un préstamo vencido o con un equipo que regresa dañado?
- ¿Distinguió entre el estado de la solicitud y el estado físico del equipo?

### Fase 2. Matriz de actores

**Prompt:**

> Con base en el análisis del problema que realizaste, construye una matriz de actores y responsabilidades. Identifica los actores principales y secundarios, sus responsabilidades, las operaciones que pueden realizar y los permisos que necesitan. Posteriormente, genera una matriz que relacione los actores con los módulos funcionales del sistema. Finalmente, identifica posibles conflictos de permisos o responsabilidades que debamos resolver antes del diseño de la arquitectura. Guarda el resultado en un archivo denominado matriz_actores.md.

**Respuesta de Cline:** _(pegar)_

**Gobernanza (no aceptar automáticamente):**
- ¿Faltan actores? (por ejemplo, el visitante que se registra, o un coordinador).
- ¿Hay responsabilidades duplicadas entre Encargado y Administrador? ¿Es intencional?
- ¿Un alumno puede ver o cancelar la solicitud de otro alumno?
- ¿Cualquier docente puede autorizar cualquier solicitud o solo la que le dirigieron?
- ¿Quién cierra un préstamo? ¿Quién decide que un equipo está dañado?
- ¿Qué operaciones requieren autorización?

**Correcciones del equipo:** _(anotar; comparar con `docs/matriz_actores.md`, sección 4)_

### Fase 3. Arquitectura

**Prompt:**

> Actúa como arquitecto de software. Considerando los requerimientos, actores, responsabilidades y reglas de negocio identificados, propón tres alternativas de arquitectura para desarrollar LabControl: arquitectura monolítica modular, arquitectura cliente-servidor organizada por capas y arquitectura basada en microservicios. Para cada alternativa describe funcionamiento general, componentes principales, comunicación entre componentes, ventajas y desventajas, complejidad de implementación, posibilidades de crecimiento y necesidades de infraestructura. Finalmente, recomienda una arquitectura considerando que somos estudiantes y contamos con un tiempo limitado para desarrollar el proyecto. Incluye un diagrama de arquitectura utilizando Mermaid. No generes código todavía. Guarda esta propuesta en PROPUESTA_ARQUITECTURA.MD

**Respuesta de Cline:** _(pegar)_

**Cuestionamientos:** si propone microservicios, pregúntenle qué servicios realmente necesitan, qué datos maneja cada uno, cómo se comunican, qué pasa si uno cae, si hace falta un API Gateway y si vale la pena la complejidad. Argumento clave para LabControl: una entrega modifica la solicitud, los equipos y el historial a la vez; en un monolito es una transacción de base de datos, con microservicios requeriría transacciones distribuidas.

**Decisión del equipo:** _(anotar; comparar con `docs/PROPUESTA_ARQUITECTURA.MD`)_

### Fase 4. Stack tecnológico

**Prompt:**

> Con base en la arquitectura seleccionada, propón un stack tecnológico completo para el desarrollo de LabControl. Evalúa las siguientes tecnologías: Backend: Node.js con Express o NestJS, o Spring Boot. Persistencia: MySQL o PostgreSQL. ORM: Prisma o Spring Data JPA. Frontend: React, Vue o JavaScript. Seguridad: autenticación y autorización mediante JWT cuando corresponda. Infraestructura: Docker y, si se justifica, Kubernetes. Para cada tecnología explica su función, ventajas, desventajas y justificación de uso. Presenta la propuesta final en una tabla e identifica cómo se integrarán las tecnologías. Guarda esta propuesta en un archivo PROPUESTA_STACK.MD. No generes código hasta que autoricemos el stack tecnológico.

**Respuesta de Cline:** _(pegar)_

**Cuestionamientos:**
- Pídanle versiones concretas y verifiquen en npm que existan y sean estables. (Ejemplo real de este proyecto: la etiqueta `latest` de Prisma apuntaba a una versión candidata; se fijó Prisma 6.19, que es estable.)
- ¿Justificó Docker solo para la base de datos o quiso contenerizar todo?

**Decisión del equipo:** _(anotar; comparar con `docs/PROPUESTA_STACK.MD`)_

### Fase 5. Plan de actuación

**Prompt:**

> Hemos revisado y aprobado el análisis, la matriz de actores, la arquitectura y el stack tecnológico. Ahora necesito que generes un plan de actuación para desarrollar el proyecto. Divide el desarrollo en fases y tareas específicas. Para cada tarea indica: identificador, descripción, archivos que deberán crearse o modificarse, dependencias con otras tareas, resultado esperado, criterios para considerar terminada la tarea y pruebas que deberán realizarse. Organiza las actividades considerando primero la base de datos y el backend, posteriormente el frontend y finalmente la integración. Genera el documento PLAN_DESARROLLO.md. No ejecutes todavía ninguna tarea. Primero necesito revisar y aprobar el plan.

**Respuesta de Cline:** _(pegar)_

**Revisión:** ¿corresponde a la arquitectura aprobada?, ¿hay tareas innecesarias?, ¿las tareas son pequeñas y verificables?, ¿hay estrategia de integración frontend–backend?, ¿están contempladas las pruebas?

### Fase 6. Ejecución por tareas

Para cada tarea (T01 a T12) se usa el mismo prompt, cambiando el número:

> Ejecuta exclusivamente la tarea T05 del documento PLAN_DESARROLLO.md. Antes de modificar archivos: revisa la estructura actual del proyecto, comprueba las dependencias existentes, identifica los archivos que necesitas modificar y explica brevemente cómo implementarás la tarea. Después desarrolla la funcionalidad. Al terminar: ejecuta las pruebas correspondientes, verifica que no se hayan afectado funcionalidades anteriores, identifica errores o advertencias, documenta los archivos modificados y genera un informe de ejecución en formato Markdown. No continúes con la siguiente tarea sin mi autorización.

Ya que el código existe, una forma válida de usar Cline en esta fase es pedirle que **revise** cada tarea en vez de escribirla desde cero:

> Revisa la implementación de la tarea T05 del PLAN_DESARROLLO.md (backend/src/modules/solicitudes). Comprueba que cumple las reglas RN01 a RN07 y RN12 de docs/01_ANALISIS_PROBLEMA.md, ejecuta `npm test` e indica si encuentras errores, casos no cubiertos o riesgos de seguridad. No modifiques archivos sin mi autorización.

| Tarea | Prompt usado | ¿Qué propuso o encontró Cline? | ¿Lo aceptamos? ¿Por qué? |
|-------|--------------|--------------------------------|--------------------------|
| T01 | | | |
| T02 | | | |
| T03 | | | |
| T04 | | | |
| T05 | | | |
| T06 | | | |
| T07 | | | |
| T08–T09 | | | |
| T10 | | | |
| T11 | | | |
| T12 | | | |

### Fase 7. Git

Ver el prompt para commits en `docs/GUIA_GIT_GITHUB.md`. Registrar aquí si Cline logró hacer commit y push, y qué comandos se le aprobaron o rechazaron.

## Problemas reales encontrados durante el desarrollo (útiles para la exposición)

Estos ocurrieron al construir el proyecto y muestran por qué no se debe aceptar código generado por IA sin revisarlo:

| Problema | Cómo se detectó | Corrección |
|----------|-----------------|------------|
| "Hoy" se calculaba en UTC: en México, después de las 18:00 el sistema habría rechazado préstamos para el mismo día. | Revisando el recorrido de punta a punta y la hora del navegador. | `hoy()` usa la zona `America/Mexico_City`; se probó con zonas UTC+14 y UTC−11. Ver INFORME_T10. |
| El script de pruebas usaba `prisma migrate reset`, que borra la base; Prisma lo bloquea cuando lo ejecuta una IA. | Al correr `npm test` la primera vez. | Se usa `prisma migrate deploy` + `TRUNCATE` en la base de pruebas. Ver INFORME_T03. |
| La versión `latest` de Prisma en npm era una candidata (rc). | Al revisar versiones antes de instalar. | Se fijó Prisma 6.19.3. Ver INFORME_T02. |
| Dos solicitudes pendientes del mismo equipo podían autorizarse ambas. | Al diseñar las pruebas de RN07. | Revalidación de disponibilidad dentro de la transacción al autorizar. |
| `<Link to={-1}>` no funciona en React Router. | Al revisar el código del frontend. | Botón con `navigate(-1)`. |
