# API 05 — Pedidos

**Estado:** [x] Completado · **Responsable:** usuario, único responsable de la migración  
**Dependencia:** [api-04-productos-imagenes.md](./api-04-productos-imagenes.md)  
**Inicio:** 2026-12-27 · **Cierre:** 2026-12-27

## Alcance

Creación de pedidos, validación de productos y stock, cálculo de importes, consultas administrativas y actualización de estado.

## Pasos

- [x] Definir tipos de solicitud de checkout, líneas de pedido, pedido persistido y estados.
- [x] Incorporar el esquema de pedidos al tipo de base de datos Supabase y migrar el repositorio base junto con el repositorio de pedidos.
- [x] Convertir validador, servicio, controlador, rutas y repositorio de pedidos.
- [x] Tipar el cruce de productos con IDs del carrito y resultados de Supabase.
- [x] Revisar importes, moneda, cantidades y campos opcionales para evitar cambios silenciosos al contrato.
- [x] Añadir pruebas para carrito vacío, producto inexistente/inactivo, stock insuficiente y cálculo de total.
- [x] Añadir pruebas para consulta administrativa y transición de estado autorizada.

## Criterio de salida

- [x] Solicitud y respuesta de creación de pedido mantienen el contrato actual.
- [x] Casos de stock y errores de consulta/persistencia están cubiertos.

## Ejecución

- **Fecha de inicio/cierre:** 2026-12-27 / 2026-12-27
- **Comandos y resultados:** `npm --prefix api run typecheck` pasó; `npm --prefix api test` pasó (32 pruebas, incluye build); `git diff --check` pasó.
- **Bloqueos/defectos preexistentes:** `wompiService.js` sigue pendiente de API 06 y contiene referencias indefinidas a `wompi` y `emailService`; no se migró ni se validó el flujo externo de pagos en este slice.
