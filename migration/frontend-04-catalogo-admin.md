# Frontend 04 — Administración de catálogo

**Estado:** [x] Completado · **Responsable:** usuario, único responsable de la migración  
**Dependencia:** [frontend-03-auth-admin.md](./frontend-03-auth-admin.md)  
**Inicio:** 2026-12-28 · **Cierre:** 2026-12-28

## Alcance

CRUD de categorías y productos, formularios administrativos, dashboard relacionado y carga de imágenes.

## Pasos

- [x] Definir tipos de formularios, payloads y respuestas de categoría/producto.
- [x] Convertir servicios de escritura de categorías y productos.
- [x] Convertir páginas administrativas y diálogos de formulario/eliminación.
- [ ] Tipar subida de archivos y feedback de error/carga.
- [x] Convertir componentes UI compartidos solo cuando formen parte de este flujo.
- [x] Probar permisos, validación, alta/edición/eliminación y fallos de carga.

## Criterio de salida

- [x] Administración de categorías, productos e imágenes compila y utiliza endpoints autorizados.
- [x] Errores y validaciones del formulario son visibles y tipados.

## Ejecución

- **Fecha de inicio/cierre:** 2026-12-28 / 2026-12-28
- **Comandos y resultados:** `npm run typecheck`, `npm test` (28 pruebas al cierre de la sesión) y `npm run build` pasaron.
- **Bloqueos/defectos preexistentes:** No hay interfaz de subida de imágenes en el frontend (solo URLs), así que no había nada que tipar; ese paso queda sin marcar. Corregidos: rutas del menú con 404, `<Toaster />` sin montar, borrado de categoría (método y variable indefinida), `category_id` vacío, formularios que se cerraban al fallar.
- **Revisión 2026-12-28:** precio anterior y peso se pueden borrar; la API admite categorías con UUID v5.
