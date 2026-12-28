# Instrucciones para agentes

Estas instrucciones aplican a este repositorio. Consulta la guía específica del área que estés modificando:

- [Seguridad de la API](.github/instructions/security.instructions.md) — `api/**/*.{js,ts}`
- [Prácticas de Node.js para la API](.github/instructions/node-api.instructions.md) — `api/**/*.{js,ts}`
- [Accesibilidad web](.github/instructions/accessibility.instructions.md) — `src/**/*.{jsx,tsx,css}` e `index.html`
- [Pruebas y validación](.github/instructions/testing.instructions.md) — frontend y API
- [Tailwind CSS v4 y Vite](.github/instructions/tailwind-v4.instructions.md) — configuración de Vite y estilos/componentes del frontend
- [Rendimiento web](.github/instructions/performance.instructions.md) — frontend
- [Documentación](.github/instructions/documentation.instructions.md) — documentación, configuración y contratos de API

## Agentes disponibles

- [Revisor de código](.github/agents/code-reviewer.agent.md) — revisión manual, de solo lectura y basada en evidencia.
- [Tester](.github/agents/code-tester.agent.md) — ejecuta validaciones existentes y reporta resultados; no modifica archivos ni instala dependencias.

## Skills disponibles

Lee el `SKILL.md` correspondiente y síguelo cuando aplique:

- [design-qa](.github/skills/design-qa/SKILL.md) — después de crear o cambiar una pantalla, formulario o estilos.
- [red-green-proof](.github/skills/red-green-proof/SKILL.md) — al corregir un error o comprobar que una prueba de regresión sirve.

## Contexto del proyecto

- El frontend usa React, Vite y Tailwind CSS v4.
- La API usa Express y CommonJS dentro de `api/`.
- La configuración local vive en archivos `.env`; no compartas sus valores ni los incluyas en cambios.
- Mantén los cambios dentro del área solicitada y sigue los patrones existentes.

## Arquitectura

- Frontend y API usan Clean Architecture (`domain`, `application`, `infrastructure`, `presentation`, `main`); ver "Arquitectura" en el README.
- `domain` y `application` no importan paquetes externos ni capas exteriores. La presentación no importa infraestructura.
- Conecta implementaciones solo en `main/container.ts`. Las pruebas `architecture.test.ts` verifican estas reglas.

## Validación

- Frontend: `npm run typecheck`, `npm test` (Vitest), `npm run build` y `npm run lint`.
- API: `npm --prefix api run typecheck` y `npm --prefix api test`; el script de pruebas compila y ejecuta los casos existentes con `node:test`.
- Usa `node --check` para archivos JavaScript modificados cuando no queden cubiertos por la suite.
- El lint puede reportar problemas preexistentes del frontend. Distingue esos resultados de errores introducidos por el cambio y no amplíes el alcance para corregirlos sin necesidad.

Las guías de `.github/instructions/` adaptan recomendaciones de la colección comunitaria [github/awesome-copilot](https://github.com/github/awesome-copilot), no son una copia literal y están acotadas a este proyecto.
