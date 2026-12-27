---
description: "Criterios para probar cambios funcionales en el frontend y la API"
applyTo: "src/**/*.{js,jsx}, api/**/*.js"
---

# Pruebas y validación

- Para cambios funcionales, verifica el comportamiento afectado y los casos de error o límites relevantes; no escribas pruebas que solo repitan la implementación.
- Ejecuta los comandos existentes que cubran el cambio y reporta con precisión su resultado. No afirmes que una prueba pasó si no se ejecutó.
- Actualmente no hay un framework de pruebas configurado en el repositorio y el script `test` de la API es un placeholder. No presupongas que `npm test` funciona ni añadas dependencias de testing sin justificarlo.
- Si una modificación requiere un framework nuevo, propone primero una opción que encaje con React/Vite o Node/Express y limita la incorporación a lo necesario.
- Mantén las pruebas deterministas, independientes de credenciales reales y sin llamadas a servicios de producción.

Referencia comunitaria: [qa-engineering-best-practices.instructions.md](https://github.com/github/awesome-copilot/blob/72b50b3a8e3730d0d4f715cb8202740894414f74/instructions/qa-engineering-best-practices.instructions.md).
