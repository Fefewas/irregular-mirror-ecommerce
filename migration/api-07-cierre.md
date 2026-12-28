# API 07 — Cierre del backend

**Estado:** [x] Completado · **Responsable:** usuario, único responsable de la migración  
**Dependencia:** [api-01-base.md](./api-01-base.md) a [api-06-pagos.md](./api-06-pagos.md)  
**Inicio:** 2026-12-27 · **Cierre:** —

## Pasos

- [x] Convertir `routes/index.js`; retirar `rateLimit.js` y `apiError.js`, que no tenían referencias.
- [x] Retirar `allowJs`/`checkJs`; no quedan archivos `.js` bajo `api/src/`.
- [x] Mantener `strict: true`; el typecheck pasó sin errores.
- [x] Confirmar scripts de desarrollo, build, typecheck, test y arranque de producción en `api/package.json`.
- [x] Confirmar que `dist/`, `build/`, `node_modules/` y `*.tsbuildinfo` están ignorados por Git.
- [x] Ejecutar build, typecheck, pruebas de API, `git diff --check` y smoke test local.
- [x] Actualizar comandos de validación en el README.

## Criterio de salida

- [x] No quedan `.js` en `api/src/`.
- [x] API compila en modo estricto y conserva rutas/contratos; el smoke test de la app compilada pasó.
- [x] Validaciones y limitaciones restantes están documentadas.

## Ejecución

- **Fecha de inicio/cierre:** 2026-12-27 / 2026-12-27
- **Comandos y resultados:** `npm --prefix api run typecheck` pasó; `npm --prefix api test` compiló y pasó 42 pruebas, incluido `GET /` en la app compilada; `git diff --check` pasó; búsqueda de `api/src/**/*.js` sin coincidencias.
- **Bloqueos/defectos preexistentes:** la migración SQL `20261227_payment_email_outbox.sql` aún requiere aplicación manual y validación en Supabase antes del despliegue; no se probó con servicios reales.
- **Revisión 2026-12-28:** `npm --prefix api run typecheck` fallaba en `tsconfig.test.json` (mocks incompletos y `express.d.ts` sin incluir). Se corrigió solo en tipos de pruebas; typecheck y 42 pruebas pasan.
