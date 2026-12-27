---
description: "Prácticas de seguridad adaptadas a la API Express, Supabase, JWT, pagos y cargas de archivos de Irregular Mirror"
applyTo: "api/**/*.{js,ts}"
---

# Seguridad de la API

- Trata todo dato de rutas, query strings, cuerpos y archivos como entrada no confiable. Valídalo con los validadores Joi y el middleware existentes antes de usarlo.
- Verifica autenticación y autorización en cada ruta administrativa o que acceda a datos privados. No asumas que ocultar una acción en el frontend protege el endpoint.
- Mantén las claves secretas de Supabase, JWT, Wompi y correo exclusivamente en el backend. Nunca expongas secretos con prefijos `VITE_`, respuestas HTTP, logs ni mensajes de error.
- Para webhooks de pago, verifica la firma y consulta el estado oficial de la transacción antes de actualizar un pedido. Maneja reintentos de manera segura e idempotente.
- Limita tamaño y tipos de archivos aceptados; no confíes únicamente en el MIME declarado por el cliente. Evita procesar cargas sin límites de recursos.
- Restringe CORS a los orígenes necesarios mediante la configuración del entorno; no abras el acceso a cualquier origen en producción.
- Devuelve errores útiles para el cliente sin filtrar secretos, tokens, datos personales ni detalles internos. Registra solo lo necesario para diagnosticar.
- Al cambiar autenticación, acceso a datos o pagos, valida también los casos no autorizados, entradas inválidas y fallos de servicios externos.

Referencia comunitaria: [security-and-owasp.instructions.md](https://github.com/github/awesome-copilot/blob/72b50b3a8e3730d0d4f715cb8202740894414f74/instructions/security-and-owasp.instructions.md).
