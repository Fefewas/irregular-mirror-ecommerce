# Frontend 02 — Catálogo público

**Estado:** [x] Completado · **Responsable:** usuario, único responsable de la migración  
**Dependencia:** [frontend-01-base.md](./frontend-01-base.md)  
**Inicio:** 2026-12-28 · **Cierre:** 2026-12-28

## Alcance

Servicios del catálogo, inicio, listado/filtros, tarjetas y detalle de producto.

## Pasos

- [x] Definir tipos de respuestas de producto/categoría y filtros que reflejen el contrato de la API.
- [x] Convertir `src/services/api/client.js`, `products.js` y `categories.js` a TypeScript.
- [x] Tipar `Home`, `Catalog`, `ProductDetail` y los componentes de producto que usan estas respuestas.
- [x] Tipar estados de carga, error, datos vacíos y parámetros de consulta.
- [x] Añadir pruebas de servicio/UI según el runner acordado, sin depender de la API de producción.

## Criterio de salida

- [x] Inicio, catálogo y detalle consumen datos tipados sin cambios en URL ni UX.
- [x] Errores y carga mantienen un comportamiento explícito.

## Ejecución

- **Fecha de inicio/cierre:** 2026-12-28 / 2026-12-28
- **Comandos y resultados:** `npm run typecheck`, `npm test` (28 pruebas al cierre de la sesión) y `npm run build` pasaron.
- **Bloqueos/defectos preexistentes:** (1) El filtro de categoría envía el slug y la API compara con `category_id`: no filtra. (2) La API devuelve productos y categorías con `is_deleted: true`, así que lo eliminado sigue visible. (3) Las consultas `["products"]` comparten caché con distintos filtros. Ninguno corregido.
- **Revisión 2026-12-28:** corregidos el filtro de categoría, los borrados visibles, los inactivos en inicio y catálogo, y la caché compartida.
