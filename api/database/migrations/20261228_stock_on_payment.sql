-- Descuenta el inventario cuando un pedido pasa a pago aprobado.
-- Ejecutar después de 20261227_payment_email_outbox.sql. No ajusta pedidos ya aprobados.

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS stock_shortage boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.deduct_stock_on_payment()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  line record;
  available integer;
BEGIN
  IF NEW.payment_status = 'approved'
     AND OLD.payment_status IS DISTINCT FROM 'approved' THEN
    -- Ordenar por producto evita bloqueos cruzados entre dos pagos simultáneos.
    FOR line IN
      SELECT (item ->> 'product_id')::uuid AS product_id,
             sum((item ->> 'quantity')::integer) AS quantity
      FROM jsonb_array_elements(to_jsonb(NEW.items)) AS item
      GROUP BY 1
      ORDER BY 1
    LOOP
      SELECT stock INTO available
      FROM public.products
      WHERE id = line.product_id
      FOR UPDATE;

      -- El dinero ya se cobró: nunca se rechaza el pago, se marca el pedido.
      IF NOT FOUND OR coalesce(available, 0) < line.quantity THEN
        NEW.stock_shortage := true;
      END IF;

      UPDATE public.products
      SET stock = greatest(stock - line.quantity, 0)
      WHERE id = line.product_id;
    END LOOP;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS orders_deduct_stock_on_payment ON public.orders;

CREATE TRIGGER orders_deduct_stock_on_payment
BEFORE UPDATE OF payment_status ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.deduct_stock_on_payment();
