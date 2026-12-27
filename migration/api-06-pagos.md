# API 06 — Wompi y correo

**Estado:** [x] Completado · **Responsable:** usuario, único responsable de la migración  
**Dependencia:** [api-05-pedidos.md](./api-05-pedidos.md)  
**Inicio:** 2026-12-27 · **Cierre:** 2026-12-27

## Alcance

Firma de integridad para checkout, webhook Wompi, conciliación del estado oficial y notificación por correo.

## Pasos

- [x] Definir tipos del payload de webhook, firma, transacción externa y estados de pago.
- [x] Crear esquema local de outbox para notificaciones con encolado transaccional e idempotente.
- [x] Convertir servicios Wompi y correo, controlador y rutas relacionadas.
- [x] Tipar respuestas HTTP del proveedor y manejar explícitamente respuestas inesperadas.
- [x] Verificar firma antes de modificar pedidos y conservar procesamiento seguro ante reintentos.
- [x] Procesar/reintentar correos de outbox con claims con vencimiento y backoff.
- [x] Añadir pruebas con respuestas simuladas para firmas inválidas/válidas, estados y fallos externos.
- [x] Confirmar que las pruebas no usan llaves reales, endpoints de producción ni envían correos.

## Criterio de salida

- [x] Flujo de pago compila y las actualizaciones de pedido se basan en transacciones verificadas.
- [x] Firma, repetición del webhook y errores externos tienen pruebas.

## Ejecución

- **Fecha de inicio/cierre:** 2026-12-27 / 2026-12-27
- **Comandos y resultados:** `npm --prefix api run typecheck` pasó; `npm --prefix api test` pasó (42 pruebas, incluye build); `git diff --check` pasó.
- **Requisito antes de despliegue:** ejecutar `api/database/migrations/20261227_payment_email_outbox.sql` en Supabase. No se aplicó ni se validó contra una base de datos real en esta tarea. La URL existente `/api/wehooks/wompi` se conserva para no romper la configuración del webhook.
- **Limitación de entrega:** la outbox reintenta correos al menos una vez; si el proceso cae después de que SMTP acepte el mensaje y antes de marcarlo enviado, puede haber duplicados.
