---
description: "Criterios de accesibilidad para la tienda y el panel administrativo"
applyTo: "src/**/*.{jsx,tsx,css}, index.html"
---

# Accesibilidad del frontend

- Prefiere HTML semántico y controles nativos. Usa los componentes accesibles existentes de Radix cuando corresponda, sin reemplazar su comportamiento de teclado o foco.
- Asegura que todas las funciones estén disponibles mediante teclado y que el foco sea visible, lógico y no quede oculto por diálogos, drawers o navegación fija.
- Asocia cada campo de formulario con una etiqueta visible; relaciona mensajes de error y ayuda con su campo y no comuniques errores solo mediante color.
- Da nombres accesibles a botones e iconos interactivos. Añade texto alternativo útil a imágenes informativas y texto alternativo vacío a las decorativas.
- Conserva el idioma español de la interfaz y declara correctamente el idioma principal del documento.
- Para cambios en diálogos, formularios, navegación o contenido dinámico, considera lectores de pantalla, estados de carga y confirmaciones de acciones.
- No agregues roles ARIA que dupliquen o contradigan semántica nativa. Usa ARIA solo cuando HTML y los componentes existentes no expresen el estado necesario.

Referencia comunitaria: [a11y.instructions.md](https://github.com/github/awesome-copilot/blob/72b50b3a8e3730d0d4f715cb8202740894414f74/instructions/a11y.instructions.md).
