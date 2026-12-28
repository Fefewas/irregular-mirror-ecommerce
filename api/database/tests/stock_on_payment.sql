-- Prueba del descuento de inventario. SOLO para una base desechable:
--   ./api/database/tests/run.sh
-- Recrea un esquema mínimo; el real vive en Supabase y no está en el repositorio.
\set ON_ERROR_STOP on
CREATE ROLE anon;
CREATE ROLE authenticated;
CREATE ROLE service_role;

CREATE TABLE public.products (
  id uuid PRIMARY KEY,
  stock integer NOT NULL CHECK (stock >= 0)
);
CREATE TABLE public.orders (
  id uuid PRIMARY KEY,
  status text NOT NULL DEFAULT 'pendiente',
  payment_status text NOT NULL DEFAULT 'pending',
  payment_reference text,
  items jsonb NOT NULL
);

\i /db/migrations/20261227_payment_email_outbox.sql
\if :apply_stock
\i /db/migrations/20261228_stock_on_payment.sql
\i /db/migrations/20261228_stock_on_payment.sql
\endif

INSERT INTO public.products VALUES
  ('00000000-0000-4000-8000-000000000001', 10),
  ('00000000-0000-4000-8000-000000000002', 1);

-- Pedido 1: dos líneas del mismo producto. Pedido 2: pide más de lo que hay.
INSERT INTO public.orders (id, items) VALUES
  ('10000000-0000-4000-8000-000000000001', '[
     {"product_id":"00000000-0000-4000-8000-000000000001","quantity":2},
     {"product_id":"00000000-0000-4000-8000-000000000001","quantity":1}]'),
  ('10000000-0000-4000-8000-000000000002', '[
     {"product_id":"00000000-0000-4000-8000-000000000002","quantity":3}]'),
  ('10000000-0000-4000-8000-000000000003', '[
     {"product_id":"00000000-0000-4000-8000-000000000001","quantity":5}]');

SELECT public.apply_wompi_payment('10000000-0000-4000-8000-000000000001', 't1', 'approved');
-- El webhook repetido no vuelve a descontar.
SELECT public.apply_wompi_payment('10000000-0000-4000-8000-000000000001', 't1', 'approved');
SELECT public.apply_wompi_payment('10000000-0000-4000-8000-000000000002', 't2', 'approved');
SELECT public.apply_wompi_payment('10000000-0000-4000-8000-000000000003', 't3', 'declined');

DO $$
BEGIN
  ASSERT (SELECT stock FROM public.products WHERE id = '00000000-0000-4000-8000-000000000001') = 7,
    'el pago aprobado debe descontar una sola vez (esperado 7)';
  ASSERT (SELECT stock FROM public.products WHERE id = '00000000-0000-4000-8000-000000000002') = 0,
    'sin existencias suficientes el stock queda en 0';
  ASSERT (SELECT payment_status FROM public.orders WHERE id = '10000000-0000-4000-8000-000000000002') = 'approved',
    'un pago ya cobrado se registra aunque falte inventario';
  ASSERT (SELECT to_jsonb(o) ->> 'stock_shortage' FROM public.orders o WHERE id = '10000000-0000-4000-8000-000000000002') = 'true',
    'el pedido sin existencias debe quedar marcado';
  ASSERT (SELECT to_jsonb(o) ->> 'stock_shortage' FROM public.orders o WHERE id = '10000000-0000-4000-8000-000000000001') = 'false',
    'el pedido normal no se marca';
END;
$$;
\echo OK: inventario
