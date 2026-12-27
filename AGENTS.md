# Instrucciones para agentes

Estas instrucciones aplican a este repositorio. Consulta la guía específica del área que estés modificando:

- [Seguridad de la API](.github/instructions/security.instructions.md) — `api/**/*.js`
- [Prácticas de Node.js para la API](.github/instructions/node-api.instructions.md) — `api/**/*.js`
- [Accesibilidad web](.github/instructions/accessibility.instructions.md) — `src/**/*.{jsx,css}` e `index.html`
- [Pruebas y validación](.github/instructions/testing.instructions.md) — frontend y API
- [Tailwind CSS v4 y Vite](.github/instructions/tailwind-v4.instructions.md) — configuración de Vite y estilos/componentes del frontend
- [Rendimiento web](.github/instructions/performance.instructions.md) — frontend
- [Documentación](.github/instructions/documentation.instructions.md) — documentación, configuración y contratos de API

## Agentes disponibles

- [Revisor de código](.github/agents/code-reviewer.agent.md) — revisión manual, de solo lectura y basada en evidencia.
- [Tester](.github/agents/code-tester.agent.md) — ejecuta validaciones existentes y reporta resultados; no modifica archivos ni instala dependencias.

## Contexto del proyecto

- El frontend usa React, Vite y Tailwind CSS v4.
- La API usa Express y CommonJS dentro de `api/`.
- La configuración local vive en archivos `.env`; no compartas sus valores ni los incluyas en cambios.
- Mantén los cambios dentro del área solicitada y sigue los patrones existentes.

## Validación

- Frontend: `npm run build` y `npm run lint`.
- API: `node --check` sobre los archivos JavaScript modificados y una comprobación apropiada de su comportamiento.
- No hay actualmente una suite de pruebas configurada. El script `test` de la API es un placeholder que falla; no informes ese comando como una prueba ejecutada con éxito.
- El lint puede reportar problemas preexistentes del frontend. Distingue esos resultados de errores introducidos por el cambio y no amplíes el alcance para corregirlos sin necesidad.

Las guías de `.github/instructions/` adaptan recomendaciones de la colección comunitaria [github/awesome-copilot](https://github.com/github/awesome-copilot), no son una copia literal y están acotadas a este proyecto.
