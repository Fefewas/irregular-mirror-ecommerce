# API 01 — Base y TypeScript

**Estado:** [x] Completado · **Responsable:** usuario, único responsable de la migración  
**Dependencia:** [00-preparacion.md](./00-preparacion.md)  
**Inicio:** 2026-12-27 · **Cierre:** 2026-12-27

## Alcance

Arranque, configuración, composición de Express, errores comunes y tipado inicial del request autenticado.

## Pasos

- [x] Agregar TypeScript, tipos de Node/Express y configuración `tsconfig` propia de `api/`.
- [x] Definir salida compilada fuera de las fuentes y excluirla de Git/lint.
- [x] Convertir `config/env`, `config/supabase`, `app` y `server` a `.ts`.
- [x] Convertir el manejo central de errores y middleware base; tipar parámetros de Express.
- [x] Definir tipos de configuración con valores opcionales/obligatorios coherentes con validación de entorno, sin ocultar faltantes con casts.
- [x] Configurar scripts de build, typecheck, desarrollo y arranque compilado sin cambiar rutas o comportamiento.
- [x] Añadir pruebas iniciales de configuración, respuesta de salud y formato común de errores, según el runner elegido.

## Criterio de salida

- [x] El servidor TypeScript compila y arranca en entorno local.
- [x] Configuración inválida o ausente se reporta explícitamente.
- [x] No se exponen valores de `.env`; `api/dist` no se incluye en Git.

## Ejecución

- **Fecha de inicio/cierre:** 2026-12-27 / 2026-12-27
- **Comandos y resultados:** `npm --prefix api run typecheck` pasó; `npm --prefix api test` pasó (build + 4 pruebas); `npm run build` pasó; `npm --prefix api start` arrancó desde `dist`; `npm run api:dev` arrancó desde TSX; `git diff --check` pasó.
- **Lint:** se mantiene en 55 errores y 1 advertencia del frontend (igual a la línea base).
- **Notas:** `npm install` reportó 10 vulnerabilidades en el árbol de dependencias (2 moderadas, 7 altas, 1 crítica); no se ejecutó `npm audit fix`.
- **Bloqueos/defectos preexistentes:** quedan 33 fuentes JS en `api/src/`; se migrarán en los siguientes slices.
