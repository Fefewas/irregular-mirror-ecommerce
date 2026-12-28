-- Mantiene el inventario al día también con los cambios manuales de estado.
-- Ejecutar después de 20261228_stock_on_payment.sql, al que reemplaza: no volver
-- a ejecutar aquel después de este, porque se descontaría dos veces.
--
-- * Descuenta una sola vez cuando el pedido se confirma: pago aprobado, o estado
--   pagado, enviado o entregado.
-- * Al cancelar repone lo descontado, salvo que ya estuviera enviado o entregado.

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS stock_shortage boolean NOT NULL DEFAULT false;

-- stock_deducted guarda cuántas unidades se sacaron de cada producto; NULL = nada.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'orders'
      AND column_name = 'stock_deducted'
  ) THEN
    ALTER TABLE public.orders ADD COLUMN stock_deducted jsonb;
    -- De los pedidos ya confirmados no se sabe qué se descontó: se dan por
    -- atendidos, para no descontarlos otra vez ni reponer unidades de más.
    UPDATE public.orders SET stock_deducted = '{}'::jsonb
    WHERE payment_status = 'approved'
       OR status IN ('pagado', 'enviado', 'entregado');
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.sync_order_stock()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  line record;
  available integer;
  taken integer;
  deducted jsonb := '{}'::jsonb;
BEGIN
  IF NEW.status = 'cancelado' THEN
    IF OLD.status IS DISTINCT FROM 'cancelado'
       AND OLD.status NOT IN ('enviado', 'entregado')
       AND OLD.stock_deducted IS NOT NULL THEN
      FOR line IN
        SELECT key::uuid AS product_id, value::integer AS quantity
        FROM jsonb_each_text(OLD.stock_deducted)
        ORDER BY 1
      LOOP
        UPDATE public.products
        SET stock = stock + line.quantity
        WHERE id = line.product_id;
      END LOOP;
      NEW.stock_deducted := NULL;
      NEW.stock_shortage := false;
    END IF;

  ELSIF OLD.stock_deducted IS NULL AND (
    (NEW.payment_status = 'approved'
      AND OLD.payment_status IS DISTINCT FROM 'approved')
    OR (NEW.status IN ('pagado', 'enviado', 'entregado')
      AND OLD.status IS DISTINCT FROM NEW.status)
  ) THEN
    -- Ordenar por producto evita bloqueos cruzados entre dos pedidos simultáneos.
    FOR line IN
      SELECT (item ->> 'product_id')::uuid AS product_id,
             sum((item ->> 'quantity')::integer)::integer AS quantity
      FROM jsonb_array_elements(to_jsonb(NEW.items)) AS item
      GROUP BY 1
      ORDER BY 1
    LOOP
      SELECT stock INTO available
      FROM public.products
      WHERE id = line.product_id
      FOR UPDATE;

      -- El pedido ya está confirmado: no se rechaza, se marca el faltante.
      IF NOT FOUND OR coalesce(available, 0) < line.quantity THEN
        NEW.stock_shortage := true;
      END IF;

      taken := least(greatest(coalesce(available, 0), 0), line.quantity);
      IF taken > 0 THEN
        UPDATE public.products
        SET stock = stock - taken
        WHERE id = line.product_id;
        deducted := deducted || jsonb_build_object(line.product_id::text, taken);
      END IF;
    END LOOP;
    NEW.stock_deducted := deducted;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS orders_deduct_stock_on_payment ON public.orders;
DROP FUNCTION IF EXISTS public.deduct_stock_on_payment();
DROP TRIGGER IF EXISTS orders_sync_stock ON public.orders;

CREATE TRIGGER orders_sync_stock
BEFORE UPDATE OF status, payment_status ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.sync_order_stock();
