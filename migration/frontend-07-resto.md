# Frontend 07 — Páginas y componentes restantes

**Estado:** [x] Completado · **Responsable:** usuario, único responsable de la migración  
**Dependencia:** slices frontend 01–06  
**Inicio:** 2026-12-28 · **Cierre:** 2026-12-28

## Alcance

Páginas estáticas, layout compartido, hooks, utilidades y componentes UI no migrados en los slices funcionales.

## Pasos

- [x] Inventariar los `.js`/`.jsx` restantes bajo `src/` y agruparlos según sus consumidores.
- [x] Convertir páginas informativas, layout, navegación, footer y manejo de página no encontrada.
- [x] Convertir hooks y utilidades compartidas con tipos de retorno y parámetros explícitos.
- [x] Migrar componentes UI de forma incremental; conservar las APIs públicas y variantes existentes.
- [x] Eliminar casts inseguros introducidos por la conversión; documentar únicamente excepciones necesarias.
- [x] Ejecutar typecheck después de cada grupo de componentes y corregir consumidores directos.

## Criterio de salida

- [x] No quedan fuentes `.js` ni `.jsx` de aplicación bajo `src/`.
- [x] Las páginas y componentes conservan comportamiento, accesibilidad y estilos.

## Ejecución

- **Fecha de inicio/cierre:** 2026-12-28 / 2026-12-28
- **Comandos y resultados:** `npm run typecheck`, `npm test` (29 pruebas) y `npm run build` pasaron.
- **Bloqueos/defectos preexistentes:** se migraron 10 archivos para uso futuro y se eliminaron 36 sin uso (referencia en `README.md`). Se montó `ScrollToTop` y `main.tsx` usa `lib/query-client`.
