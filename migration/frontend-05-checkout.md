# Frontend 05 — Carrito, checkout y pago

**Estado:** [x] Completado · **Responsable:** usuario, único responsable de la migración  
**Dependencia:** [frontend-04-catalogo-admin.md](./frontend-04-catalogo-admin.md) y API completa  
**Inicio:** 2026-12-28 · **Cierre:** 2026-12-28

## Alcance

Estado del carrito, captura de datos del cliente, creación de pedido y comienzo del pago.

## Pasos

- [x] Definir tipos del carrito, datos de envío, solicitud y respuesta de pedido/Wompi.
- [x] Convertir `cartStore`, drawer del carrito, servicio de pedidos y página Checkout.
- [x] Tipar el cruce entre producto del catálogo, línea del carrito y payload de API.
- [x] Mantener en servidor el cálculo confiable de precios y totales.
- [x] Probar carrito vacío, cantidades, validación de datos, errores API y checkout exitoso simulado.
- [x] Comprobar que no se envían datos a Wompi real durante las pruebas.

## Criterio de salida

- [x] Carrito y checkout conservan el flujo y contrato actuales con datos tipados.
- [x] Fallos de pedido y pago se muestran sin borrar información inesperadamente.

## Ejecución

- **Fecha de inicio/cierre:** 2026-12-28 / 2026-12-28
- **Comandos y resultados:** `npm run typecheck`, `npm test` (28 pruebas al cierre de la sesión) y `npm run build` pasaron. No se llamó a Wompi ni a la API real.
- **Bloqueos/defectos preexistentes:** Corregido: el error del pedido no se mostraba; se retiraron `console.log` con datos del cliente. Pendiente: el frontend no inicia el pago en Wompi (ignora la respuesta) y no vacía el carrito tras un pedido exitoso.
- **Revisión 2026-12-28:** el carrito se vacía tras un pedido y las respuestas no JSON muestran un mensaje en español. Sigue pendiente el pago con Wompi.
