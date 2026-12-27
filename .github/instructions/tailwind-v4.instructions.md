---
description: "Uso de Tailwind CSS v4 en el frontend Vite de Irregular Mirror"
applyTo: "vite.config.js, src/**/*.{jsx,tsx,css}"
---

# Tailwind CSS v4 y Vite

- El proyecto ya integra Tailwind CSS v4 mediante `@tailwindcss/vite`; conserva ese plugin en Vite.
- Mantén la importación `@import "tailwindcss";` y la configuración de tokens CSS en `src/index.css` con `@theme`.
- No agregues `tailwind.config.js`, configuración PostCSS ni directivas `@tailwind` de versiones anteriores, salvo que exista un requisito de compatibilidad explícito.
- Reutiliza las variables y utilidades de diseño existentes antes de introducir nuevos colores, fuentes o escalas.
- No instales de nuevo Tailwind ni el plugin para resolver problemas de estilos sin comprobar primero la configuración y el CSS de entrada.

Referencia comunitaria: [tailwind-v4-vite.instructions.md](https://github.com/github/awesome-copilot/blob/72b50b3a8e3730d0d4f715cb8202740894414f74/instructions/tailwind-v4-vite.instructions.md).
