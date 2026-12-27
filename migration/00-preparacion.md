# 00 — Preparación

**Estado:** [x] Completado · **Responsable:** usuario, único responsable de la migración  
**Inicio:** 2026-12-27 · **Cierre:** 2026-12-27

## Pasos

- [x] Confirmar rama y estado del worktree; no sobrescribir cambios existentes.
- [x] Registrar línea base: `npm run build`, `npm run lint`, sintaxis de API (`node --check`) y smoke test local de arranque.
- [x] Registrar advertencias y fallos preexistentes sin atribuirlos a TypeScript.
- [x] Elegir y documentar runner de pruebas para API y frontend. Se usará `node:test` para API y Vitest + React Testing Library para frontend.
- [x] Decidir estrategia de API: TypeScript compilado a CommonJS para ejecución de producción; no migrar a ESM en el mismo cambio.
- [x] Acordar scripts de typecheck separados para API y frontend. Vite build por sí solo no sustituye `tsc`.
- [x] Revisar el entorno disponible: Node v26.14.0/npm 11.21.3. Se compilará a JavaScript para no depender del soporte de TypeScript del runtime de producción.
- [x] Mantener las variables de entorno y los secretos fuera de Git y de esta carpeta.

## Criterio de salida

- [x] Decisiones de compilación, pruebas y scripts registradas aquí.
- [x] Línea base con resultados, fecha y comandos; secretos omitidos.

## Ejecución

- **Fecha de inicio/cierre:** 2026-12-27 / 2026-12-27
- **Comandos y resultados:** `npm run build` pasó (advertencia existente: bundle JS > 500 kB); `npm run lint` falló con 55 errores y 1 advertencia en 38 archivos del frontend; `node --check` pasó en los 38 JS de API; `PORT=43137 timeout --signal=TERM 4s npm run api:start` inició y mantuvo activa la API.
- **Decisiones:** API CommonJS compilada con TypeScript; pruebas API con `node:test`; frontend con Vitest + React Testing Library al iniciar su fase.
- **Bloqueos/defectos preexistentes:** lint base tiene 55 errores y 1 advertencia; API test actual es placeholder. No se atribuyen a la migración.
