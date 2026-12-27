CREATE TABLE IF NOT EXISTS public.payment_email_outbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  event_type text NOT NULL CHECK (event_type = 'payment_approved'),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'processing', 'sent')),
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  next_attempt_at timestamptz NOT NULL DEFAULT now(),
  locked_until timestamptz,
  sent_at timestamptz,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (order_id, event_type)
);

CREATE INDEX IF NOT EXISTS payment_email_outbox_pending_idx
  ON public.payment_email_outbox (next_attempt_at, created_at)
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS payment_email_outbox_processing_idx
  ON public.payment_email_outbox (locked_until)
  WHERE status = 'processing';

ALTER TABLE public.payment_email_outbox ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.payment_email_outbox
  FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.payment_email_outbox TO service_role;

CREATE OR REPLACE FUNCTION public.enqueue_payment_approval_email()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.payment_status = 'approved'
     AND OLD.payment_status IS DISTINCT FROM 'approved' THEN
    INSERT INTO public.payment_email_outbox (order_id, event_type)
    VALUES (NEW.id, 'payment_approved')
    ON CONFLICT (order_id, event_type) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS orders_enqueue_payment_approval_email
  ON public.orders;

CREATE TRIGGER orders_enqueue_payment_approval_email
AFTER UPDATE OF payment_status ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.enqueue_payment_approval_email();

CREATE OR REPLACE FUNCTION public.claim_payment_email_outbox(
  p_limit integer,
  p_lease_seconds integer
)
RETURNS SETOF public.payment_email_outbox
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  WITH candidates AS (
    SELECT id
    FROM public.payment_email_outbox
    WHERE (status = 'pending' AND next_attempt_at <= now())
       OR (status = 'processing' AND locked_until <= now())
    ORDER BY next_attempt_at, created_at
    LIMIT LEAST(GREATEST(COALESCE(p_limit, 10), 1), 100)
    FOR UPDATE SKIP LOCKED
  )
  UPDATE public.payment_email_outbox AS outbox
  SET status = 'processing',
      attempts = outbox.attempts + 1,
      locked_until = now() + make_interval(
        secs => LEAST(GREATEST(COALESCE(p_lease_seconds, 300), 30), 3600)
      ),
      updated_at = now()
  FROM candidates
  WHERE outbox.id = candidates.id
  RETURNING outbox.*;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_payment_email_outbox(integer, integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_payment_email_outbox(integer, integer)
  TO service_role;

CREATE OR REPLACE FUNCTION public.apply_wompi_payment(
  p_order_id uuid,
  p_transaction_id text,
  p_payment_status text
)
RETURNS TABLE (applied boolean)
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  updated_rows integer;
BEGIN
  IF p_payment_status NOT IN (
    'pending',
    'approved',
    'declined',
    'error',
    'expired',
    'voided'
  ) THEN
    RAISE EXCEPTION 'Unsupported Wompi payment status';
  END IF;

  UPDATE public.orders
  SET payment_reference = p_transaction_id,
      payment_status = p_payment_status,
      status = CASE
        WHEN p_payment_status = 'approved'
          AND status IN ('pendiente', 'cancelado') THEN 'pagado'
        WHEN p_payment_status IN ('declined', 'error', 'expired', 'voided')
          AND status = 'pendiente' THEN 'cancelado'
        ELSE status
      END
  WHERE id = p_order_id
    AND payment_status IS DISTINCT FROM 'approved'
    AND (
      payment_reference IS NULL
      OR (
        payment_reference = p_transaction_id
        AND (
          payment_status NOT IN ('declined', 'error', 'expired', 'voided')
          OR p_payment_status = 'approved'
        )
      )
      OR (
        payment_reference IS DISTINCT FROM p_transaction_id
        AND payment_status IN ('declined', 'error', 'expired', 'voided')
      )
    );

  GET DIAGNOSTICS updated_rows = ROW_COUNT;
  RETURN QUERY SELECT updated_rows > 0;
END;
$$;

REVOKE ALL ON FUNCTION public.apply_wompi_payment(uuid, text, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_wompi_payment(uuid, text, text)
  TO service_role;
