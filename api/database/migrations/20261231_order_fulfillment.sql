-- Datos de despacho del pedido y avisos de envío y de venta.
-- Ejecutar DESPUÉS de publicar la API que distingue los avisos por event_type: la
-- anterior enviaría «pago aprobado» por cada uno. Se puede repetir.

ALTER TABLE public.payment_email_outbox
  DROP CONSTRAINT IF EXISTS payment_email_outbox_event_type_check;
ALTER TABLE public.payment_email_outbox
  ADD CONSTRAINT payment_email_outbox_event_type_check
  CHECK (event_type IN ('payment_approved', 'order_shipped', 'sale_alert'));

-- Los pedidos que ya estaban enviados no deben avisar aunque se corrija su estado:
-- su aviso se da por hecho. Solo la primera vez, al crear la columna.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'orders'
      AND column_name = 'shipped_at'
  ) THEN
    ALTER TABLE public.orders ADD COLUMN shipped_at timestamptz;
    INSERT INTO public.payment_email_outbox (order_id, event_type, status)
    SELECT id, 'order_shipped', 'sent' FROM public.orders
    WHERE status IN ('enviado', 'entregado')
    ON CONFLICT (order_id, event_type) DO NOTHING;
  END IF;
END;
$$;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS carrier text,
  ADD COLUMN IF NOT EXISTS tracking_number text,
  ADD COLUMN IF NOT EXISTS admin_notes text;

CREATE OR REPLACE FUNCTION public.set_order_shipped_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'enviado' AND OLD.status IS DISTINCT FROM 'enviado' THEN
    NEW.shipped_at := coalesce(OLD.shipped_at, now());
  ELSIF NEW.status IN ('pendiente', 'pagado') THEN
    NEW.shipped_at := NULL;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS orders_set_shipped_at ON public.orders;
CREATE TRIGGER orders_set_shipped_at
BEFORE UPDATE OF status ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.set_order_shipped_at();

CREATE OR REPLACE FUNCTION public.enqueue_order_notifications()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.payment_status = 'approved'
     AND OLD.payment_status IS DISTINCT FROM 'approved' THEN
    INSERT INTO public.payment_email_outbox (order_id, event_type)
    VALUES (NEW.id, 'sale_alert')
    ON CONFLICT (order_id, event_type) DO NOTHING;
  END IF;

  IF NEW.status = 'enviado' AND OLD.status IS DISTINCT FROM 'enviado' THEN
    INSERT INTO public.payment_email_outbox (order_id, event_type)
    VALUES (NEW.id, 'order_shipped')
    ON CONFLICT (order_id, event_type) DO NOTHING;
  ELSIF NEW.status NOT IN ('enviado', 'entregado') THEN
    -- Se marcó enviado por error: si el correo aún no sale, se descarta.
    DELETE FROM public.payment_email_outbox
    WHERE order_id = NEW.id
      AND event_type = 'order_shipped'
      AND status = 'pending';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS orders_enqueue_notifications ON public.orders;
CREATE TRIGGER orders_enqueue_notifications
AFTER UPDATE OF status, payment_status ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.enqueue_order_notifications();
