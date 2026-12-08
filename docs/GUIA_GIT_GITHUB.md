# Administración del proyecto con Git y GitHub (fase 7)

## Estado actual del repositorio

El repositorio ya tiene un historial ordenado: un commit por fase de documentación (1 a 5) y un commit por tarea del plan (T01 a T12), con mensajes descriptivos en formato *Conventional Commits* (`feat`, `docs`, `test`, `chore`). Para verlo:

```bash
git log --oneline
```

## Publicar en GitHub (una sola vez)

1. En GitHub: **New repository** → nombre `labcontrol` → sin README ni `.gitignore` (ya existen) → **Create repository**.
2. En la carpeta del proyecto:

```bash
git remote add origin https://github.com/<usuario>/labcontrol.git
git push -u origin main
```

3. En **Settings → Collaborators**, invitar al otro integrante del equipo y al profesor si lo pide.

## Reglas del equipo

| Regla del curso | Cómo se cumple |
|-----------------|----------------|
| Un repositorio por equipo | `labcontrol` en la cuenta de un integrante, con el otro como colaborador. |
| Primer commit con el proyecto inicial | `docs: análisis del problema (fase 1)`. |
| Commits al completar funcionalidades importantes | Un commit por tarea del plan (T01–T12). |
| Mensajes descriptivos | Formato `tipo(módulo): qué se hizo (tarea)` con detalle en el cuerpo. |
| No subir contraseñas ni credenciales | `backend/.env` está en `.gitignore`; solo se sube `.env.example` con valores de ejemplo. |
| README actualizado | El README es el manual de instalación y se actualiza con cada cambio de uso. |
| Cada integrante participa | Ver el flujo de trabajo abajo. |

## Flujo de trabajo para los dos integrantes

Cada cambio nuevo se hace en una rama y se integra con un *pull request*, para que el otro integrante lo revise:

```bash
git checkout main && git pull
git checkout -b feat/reporte-mensual        # rama por funcionalidad
# ... cambios ...
git add -A
git commit -m "feat(panel): reporte mensual de préstamos"
git push -u origin feat/reporte-mensual
```

Después, en GitHub: **Compare & pull request** → el otro integrante revisa y aprueba → **Merge**.

Configura tu nombre y correo para que GitHub te reconozca como autor:

```bash
git config user.name "Tu Nombre"
git config user.email "tu-correo-de-github@ejemplo.com"
```

Ideas de mejoras para que cada integrante tenga commits propios: notificaciones por correo al autorizar, exportar el historial a CSV, código QR por equipo, reporte mensual en el panel, recuperación de contraseña.

## Usar Cline para los commits (experimento que pide el curso)

Cline puede ejecutar comandos de Git en la terminal de VS Code si se lo pides y apruebas cada comando. Prompt sugerido:

> Revisa los cambios pendientes con `git status` y `git diff`. Propón un mensaje de commit en formato Conventional Commits que describa los cambios. Muéstrame el comando antes de ejecutarlo. No incluyas archivos `.env` ni carpetas `node_modules`. Después de que lo apruebe, haz el commit y el push a la rama actual.

Revisa siempre lo que Cline va a ejecutar: nunca aceptes `git push --force` ni comandos que agreguen `.env`.
