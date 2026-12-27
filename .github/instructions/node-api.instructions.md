---
description: "Convenciones de Node.js para la API Express existente"
applyTo: "api/**/*.{js,ts}"
---

# Node.js en la API

- Conserva CommonJS como formato de ejecución de `api/`. Las fuentes TypeScript pueden usar imports/exports de TypeScript si `tsconfig` sigue compilando a CommonJS.
- No migres el formato de módulos a ESM como parte de cambios funcionales no relacionados.
- Sigue la separación existente entre rutas, controladores, servicios, repositorios, validadores y middleware. Reutiliza esas capas en vez de duplicar lógica.
- Usa `async`/`await` para operaciones asíncronas y propaga los errores al manejo central de Express; no ocultes fallos con valores por defecto silenciosos.
- Reutiliza dependencias y utilidades ya presentes. No agregues paquetes o cambies el runner de pruebas sin una necesidad clara.
- Mantén configuración y credenciales en el entorno del servidor; no las incluyas en el código ni en ejemplos con valores reales.

Referencia comunitaria: [nodejs-javascript-vitest.instructions.md](https://github.com/github/awesome-copilot/blob/72b50b3a8e3730d0d4f715cb8202740894414f74/instructions/nodejs-javascript-vitest.instructions.md). Esta adaptación no impone ESM ni Vitest.
