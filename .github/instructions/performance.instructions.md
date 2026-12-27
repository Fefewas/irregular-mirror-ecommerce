---
description: "Mejoras de rendimiento del frontend guiadas por mediciones"
applyTo: "src/**/*.{js,jsx,ts,tsx,css}, index.html, vite.config.js"
---

# Rendimiento web

- Prioriza el rendimiento que perciben los usuarios: carga inicial, imágenes de producto, respuesta de controles y estabilidad del diseño.
- Mide o inspecciona el comportamiento antes de optimizar; evita cambios especulativos y no impongas objetivos numéricos sin mediciones del entorno real.
- Para imágenes, evita descargar recursos que no se muestran todavía y conserva dimensiones o proporciones para reducir saltos de diseño.
- Divide código o difiere carga solo cuando el tamaño o la ruta de uso lo justifique; conserva la navegación y los estados de carga existentes.
- Usa `npm run build` para revisar el resultado de producción y compara sus advertencias con la línea base del proyecto. No atribuyas una advertencia preexistente a un cambio nuevo.
- No apliques recomendaciones exclusivas de SSR/hidratación: el frontend actual es una SPA de Vite.

Referencia comunitaria: [performance-optimization.instructions.md](https://github.com/github/awesome-copilot/blob/72b50b3a8e3730d0d4f715cb8202740894414f74/instructions/performance-optimization.instructions.md).
