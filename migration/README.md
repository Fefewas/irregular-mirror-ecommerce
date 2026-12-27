# Migración a TypeScript

> **Uso local:** esta carpeta está excluida de Git por `.gitignore`. No se subirá al repositorio remoto. Guarda una copia local si necesitas conservar el plan fuera de este equipo.

## Propósito y responsable

Migrar la aplicación gradualmente a TypeScript, primero la API (`api/`) y luego el frontend (`src/`), mediante slices funcionales verificables.

**Responsable único de la migración:** el usuario. No dividir trabajo ni asignar slices a otros colaboradores o agentes.

## Cómo registrar el progreso

- `[ ] Pendiente`: no iniciado.
- `[~] En progreso`: trabajo iniciado.
- `[x] Completado`: pasos y criterios de salida verificados.
- `[!] Bloqueado`: anotar el motivo y el siguiente paso necesario.
- Actualiza el estado y las casillas en el archivo de cada slice y en este índice al comenzar o terminarla.
- En cada slice registra la fecha de inicio/cierre y los comandos ejecutados. No marques una validación si no se ejecutó.
- Mantén este plan fuera de los commits; los cambios de código se versionan normalmente.
- Nunca copies aquí valores de `.env`, tokens, claves ni datos de clientes.

## Estado global

- [x] Preparación — [00-preparacion.md](./00-preparacion.md)
- **Backend (`api/`), en orden:**
  - [x] API base y TypeScript — [api-01-base.md](./api-01-base.md)
  - [x] Catálogo y CRUD de categorías/productos — [api-02-catalogo.md](./api-02-catalogo.md)
  - [x] Login y autorización administrativa — [api-03-auth-categorias.md](./api-03-auth-categorias.md)
  - [x] Carga de imágenes — [api-04-productos-imagenes.md](./api-04-productos-imagenes.md)
  - [x] Pedidos — [api-05-pedidos.md](./api-05-pedidos.md)
  - [x] Pagos Wompi y correo — [api-06-pagos.md](./api-06-pagos.md)
  - [x] Cierre del backend — [api-07-cierre.md](./api-07-cierre.md)
- **Frontend (`src/`), después de completar el backend:**
  - [ ] Base React/TypeScript — [frontend-01-base.md](./frontend-01-base.md)
  - [ ] Descubrimiento y detalle de productos — [frontend-02-catalogo.md](./frontend-02-catalogo.md)
  - [ ] Login y acceso administrativo — [frontend-03-auth-admin.md](./frontend-03-auth-admin.md)
  - [ ] Administración de catálogo e imágenes — [frontend-04-catalogo-admin.md](./frontend-04-catalogo-admin.md)
  - [ ] Carrito, checkout y pago — [frontend-05-checkout.md](./frontend-05-checkout.md)
  - [ ] Pedidos y dashboard administrativo — [frontend-06-pedidos-admin.md](./frontend-06-pedidos-admin.md)
  - [ ] Páginas y componentes restantes — [frontend-07-resto.md](./frontend-07-resto.md)
  - [ ] Cierre del frontend — [frontend-08-cierre.md](./frontend-08-cierre.md)

## Reglas de secuencia

1. Completa preparación antes de cambiar código.
2. Completa y verifica cada slice de API antes de iniciar el frontend.
3. No avances si falla el criterio de salida; registra el bloqueo y su evidencia.
4. Mantén el contrato HTTP existente. Si aparece un defecto preexistente, regístralo por separado y corrígelo dentro del slice solo si impide migrar o validar ese flujo.
5. La conversión de archivos y los cambios funcionales deben poder revisarse como cambios acotados; evita renombrar masivamente sin validar entre pasos.

## Criterio final

- No quedan archivos JavaScript/JSX de aplicación bajo `api/src/` ni `src/`.
- Ambos proyectos pasan sus chequeos de TypeScript y builds.
- Las pruebas elegidas para la migración y validaciones de flujos críticos pasan.
- Los comandos de desarrollo y producción están documentados y probados.
