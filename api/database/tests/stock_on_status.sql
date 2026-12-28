-- Prueba del inventario ante cambios manuales de estado. Corre después de
-- stock_on_payment.sql, sobre la misma base desechable.
\set ON_ERROR_STOP on

INSERT INTO public.products VALUES ('00000000-0000-4000-8000-00000000000a', 10),
                                   ('00000000-0000-4000-8000-00000000000b', 1);
-- Pedido que ya estaba pagado antes de la migración: no se sabe qué descontó.
INSERT INTO public.orders (id, status, payment_status, items) VALUES
  ('20000000-0000-4000-8000-000000000000', 'pagado', 'pending',
   '[{"product_id":"00000000-0000-4000-8000-00000000000a","quantity":4}]');

\if :apply_status
\i /db/migrations/20261229_stock_on_status.sql
\i /db/migrations/20261229_stock_on_status.sql
\endif

INSERT INTO public.orders (id, items) VALUES
  ('20000000-0000-4000-8000-000000000001', '[{"product_id":"00000000-0000-4000-8000-00000000000a","quantity":3}]'),
  ('20000000-0000-4000-8000-000000000002', '[{"product_id":"00000000-0000-4000-8000-00000000000b","quantity":3}]'),
  ('20000000-0000-4000-8000-000000000003', '[{"product_id":"00000000-0000-4000-8000-00000000000a","quantity":2}]');

CREATE FUNCTION pg_temp.expect(a int, b int, what text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  ASSERT (SELECT stock FROM public.products WHERE id = '00000000-0000-4000-8000-00000000000a') = a
     AND (SELECT stock FROM public.products WHERE id = '00000000-0000-4000-8000-00000000000b') = b, what;
END $$;
CREATE FUNCTION pg_temp.mark(o int, s text) RETURNS void LANGUAGE sql AS $$
  UPDATE public.orders SET status = s WHERE id = ('20000000-0000-4000-8000-00000000000' || o)::uuid;
$$;

SELECT pg_temp.mark(1, 'pagado');
SELECT pg_temp.expect(7, 1, 'marcar pagado a mano debe descontar');
SELECT public.apply_wompi_payment('20000000-0000-4000-8000-000000000001', 'x1', 'approved');
SELECT pg_temp.mark(1, 'enviado');
SELECT pg_temp.expect(7, 1, 'pago y envío posteriores no vuelven a descontar');
SELECT pg_temp.mark(1, 'cancelado');
SELECT pg_temp.expect(7, 1, 'cancelar un pedido ya enviado no repone');
SELECT pg_temp.mark(1, 'pagado');
SELECT pg_temp.expect(7, 1, 'reactivarlo no descuenta otra vez');

SELECT public.apply_wompi_payment('20000000-0000-4000-8000-000000000003', 'x3', 'approved');
SELECT pg_temp.mark(3, 'cancelado');
SELECT pg_temp.expect(7, 1, 'cancelar un pedido pagado sin enviar repone');
SELECT pg_temp.mark(3, 'cancelado');
SELECT public.apply_wompi_payment('20000000-0000-4000-8000-000000000003', 'x3', 'approved');
SELECT pg_temp.expect(7, 1, 'repetir la cancelación o el webhook no cambia nada');
SELECT pg_temp.mark(3, 'entregado');
SELECT pg_temp.expect(5, 1, 'reactivar un pedido cancelado vuelve a descontar');

SELECT pg_temp.mark(2, 'pagado');
SELECT pg_temp.expect(5, 0, 'sin existencias suficientes queda en 0');
DO $$ BEGIN
  ASSERT (SELECT stock_shortage FROM public.orders WHERE id = '20000000-0000-4000-8000-000000000002'), 'debe marcar faltante';
END $$;
SELECT pg_temp.mark(2, 'cancelado');
SELECT pg_temp.expect(5, 1, 'solo repone lo que de verdad se descontó');
DO $$ BEGIN
  ASSERT NOT (SELECT stock_shortage FROM public.orders WHERE id = '20000000-0000-4000-8000-000000000002'), 'cancelado no tiene faltante';
END $$;

SELECT pg_temp.mark(0, 'cancelado');
SELECT pg_temp.expect(5, 1, 'un pedido anterior a la migración no repone');
\echo 'OK: cambios de estado'
