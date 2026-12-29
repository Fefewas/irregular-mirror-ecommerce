-- Tarifas de envío por departamento y constancia de la autorización de datos.
-- Se puede ejecutar varias veces: no borra tarifas ya cargadas.

-- cost NULL = todavía no se envía a ese departamento; 0 = envío gratis.
CREATE TABLE IF NOT EXISTS public.shipping_rates (
  department text PRIMARY KEY,
  cost integer CHECK (cost >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Solo entra la API con su clave secreta: RLS activado y sin políticas.
ALTER TABLE public.shipping_rates ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.shipping_rates FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.shipping_rates TO service_role;

INSERT INTO public.shipping_rates (department) VALUES
  ('Amazonas'), ('Antioquia'), ('Arauca'), ('Atlántico'), ('Bogotá D.C.'),
  ('Bolívar'), ('Boyacá'), ('Caldas'), ('Caquetá'), ('Casanare'), ('Cauca'),
  ('Cesar'), ('Chocó'), ('Córdoba'), ('Cundinamarca'), ('Guainía'),
  ('Guaviare'), ('Huila'), ('La Guajira'), ('Magdalena'), ('Meta'), ('Nariño'),
  ('Norte de Santander'), ('Putumayo'), ('Quindío'), ('Risaralda'),
  ('San Andrés'), ('Santander'), ('Sucre'), ('Tolima'), ('Valle del Cauca'),
  ('Vaupés'), ('Vichada')
ON CONFLICT (department) DO NOTHING;

-- Quedan en NULL en los pedidos anteriores, que no pidieron autorización.
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS data_policy_accepted_at timestamptz,
  ADD COLUMN IF NOT EXISTS data_policy_version text;
