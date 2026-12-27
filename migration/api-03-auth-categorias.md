# API 03 — Login y autorización administrativa

**Estado:** [x] Completado · **Responsable:** usuario, único responsable de la migración  
**Dependencia:** [api-02-catalogo.md](./api-02-catalogo.md)  
**Inicio:** 2026-12-27 · **Cierre:** 2026-12-27

## Alcance

Login de administrador, JWT y tipado del middleware de autenticación. Las rutas CRUD de categorías/productos se migran con sus módulos compartidos en API 02; este slice completa y verifica su autorización.

## Pasos

- [x] Definir tipos del payload de login, claims JWT y usuario autenticado en Express.
- [x] Convertir validador, servicio/controlador/ruta de login y middleware JWT.
- [x] Validar de forma segura encabezados, claims y secretos requeridos.
- [x] Verificar que las rutas CRUD de categorías y productos migradas en API 02 sigan autenticadas.
- [x] Verificar autorización en cada ruta administrativa.
- [x] Añadir pruebas para credenciales correctas/incorrectas, token inválido/ausente y CRUD autorizado.

## Criterio de salida

- [x] Acceso público y administrativo conserva su comportamiento y límites de autorización.
- [x] No se filtran credenciales ni secretos en respuestas o logs.

## Ejecución

- **Fecha de inicio/cierre:** 2026-12-27 / 2026-12-27
- **Comandos y resultados:** `npm --prefix api run typecheck` pasó; `npm --prefix api test` pasó (17 pruebas, incluye build); `git diff --check` pasó.
- **Bloqueos/defectos preexistentes:** el frontend almacena el token de login con una clave de `localStorage` distinta a la que consulta su guardia administrativa; queda para el slice de frontend y no cambia el contrato del API.
