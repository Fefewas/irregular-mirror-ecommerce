# Frontend 03 — Login y acceso administrativo

**Estado:** [x] Completado · **Responsable:** usuario, único responsable de la migración  
**Dependencia:** [frontend-02-catalogo.md](./frontend-02-catalogo.md)  
**Inicio:** 2026-12-28 · **Cierre:** 2026-12-28

## Alcance

Login, representación de sesión/token y protección/navegación hacia administración.

## Pasos

- [x] Definir tipos de solicitud y respuesta de login acordes con la API.
- [x] Convertir servicio `auth`, página `Login` y componentes de autenticación/protección.
- [x] Tipar el estado y persistencia de sesión según el patrón actual, sin exponer secretos.
- [x] Verificar estados de credenciales inválidas, sesión ausente y token vencido.
- [x] Añadir pruebas focalizadas para login y navegación protegida.

## Criterio de salida

- [x] Login y rutas protegidas compilan y conservan autorización del backend.
- [x] Errores de autenticación no quedan ocultos ni se presentan como éxito.

## Ejecución

- **Fecha de inicio/cierre:** 2026-12-28 / 2026-12-28
- **Comandos y resultados:** `npm run typecheck`, `npm test` (28 pruebas al cierre de la sesión) y `npm run build` pasaron.
- **Bloqueos/defectos preexistentes:** Corregidos: clave de token distinta entre Login y guard; `AdminRoute` recibía mal `children`; no se enviaba `Authorization`; `/admin` sin ruta índice. Se añadió cierre de sesión ante 401 o token vencido. Pendiente: el enlace `/forgot-password` no existe.
- **Revisión 2026-12-28:** el vencimiento ya no depende del reloj local y se retiró el enlace `/forgot-password`.
