# Frontend 06 — Pedidos y dashboard administrativo

**Estado:** [x] Completado · **Responsable:** usuario, único responsable de la migración  
**Dependencia:** [frontend-03-auth-admin.md](./frontend-03-auth-admin.md) y [api-05-pedidos.md](./api-05-pedidos.md)  
**Inicio:** 2026-12-28 · **Cierre:** 2026-12-28

## Alcance

Listado/detalle de pedidos, actualización de estado y datos del dashboard.

## Pasos

- [x] Definir tipos de pedido, líneas, estados y filtros/estadísticas realmente consumidos.
- [x] Convertir servicios de consulta y actualización de pedidos.
- [x] Convertir vistas administrativas, tabla/detalle y componentes asociados.
- [x] Tipar estados de carga, lista vacía, errores y mutaciones.
- [x] Probar lectura y actualización bajo sesión administrativa.

## Criterio de salida

- [x] Vistas de pedidos/dashboard compilan y reflejan respuestas del backend.
- [x] Acciones restringidas y fallos de actualización se manejan explícitamente.

## Ejecución

- **Fecha de inicio/cierre:** 2026-12-28 / 2026-12-28
- **Comandos y resultados:** `npm run typecheck`, `npm test` (28 pruebas al cierre de la sesión) y `npm run build` pasaron.
- **Bloqueos/defectos preexistentes:** El dashboard muestra pedidos pendientes y ventas fijos en 0 (preexistente).
