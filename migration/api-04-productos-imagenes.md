# API 04 — Productos e imágenes

**Estado:** [x] Completado · **Responsable:** usuario, único responsable de la migración  
**Dependencia:** [api-03-auth-categorias.md](./api-03-auth-categorias.md)  
**Inicio:** 2026-12-27 · **Cierre:** 2026-12-27

## Alcance

Carga administrativa de imágenes a Supabase Storage. El CRUD de productos ya se migró en API 02; este slice se limita al flujo de archivos.

## Pasos

- [x] Reutilizar los tipos y el CRUD de productos migrados en API 02; no duplicarlos en este slice.
- [x] Convertir middleware de Multer, servicio, controlador y ruta de carga.
- [x] Tipar el archivo de Multer y el resultado de Storage.
- [x] Corregir y probar límite de tamaño y tipos aceptados; validar firma binaria además del MIME declarado.
- [x] Mantener autorización y forma de respuesta de la API para cargas válidas.
- [x] Añadir pruebas para archivo ausente, MIME inválido, contenido que no coincide y exceso de tamaño.

## Criterio de salida

- [x] Carga de imagen compila con tipos seguros y sigue protegida.
- [x] Límites de carga se verifican sin subir archivos a producción.

## Ejecución

- **Fecha de inicio/cierre:** 2026-12-27 / 2026-12-27
- **Comandos y resultados:** `npm --prefix api run typecheck` pasó; `npm --prefix api test` pasó (22 pruebas, incluye build); `git diff --check` pasó.
- **Bloqueos/defectos preexistentes:** —
