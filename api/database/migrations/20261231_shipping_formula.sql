-- El envío se calcula por caja (peso, medidas y trayecto), como lo cobra Servientrega.
-- Se puede ejecutar varias veces: no cambia tarifas ni ajustes ya editados.

-- Caja lista para enviar. Sin las cuatro medidas, el producto no se puede cotizar.
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS package_length_cm numeric CHECK (package_length_cm > 0),
  ADD COLUMN IF NOT EXISTS package_width_cm numeric CHECK (package_width_cm > 0),
  ADD COLUMN IF NOT EXISTS package_height_cm numeric CHECK (package_height_cm > 0),
  ADD COLUMN IF NOT EXISTS package_weight_kg numeric CHECK (package_weight_kg > 0);

-- heavy_* NULL = ese trayecto no admite cajas pesadas.
CREATE TABLE IF NOT EXISTS public.shipping_zones (
  zone text PRIMARY KEY,
  first_kg integer NOT NULL CHECK (first_kg >= 0),
  extra_kg integer NOT NULL CHECK (extra_kg >= 0),
  heavy_min integer CHECK (heavy_min >= 0),
  heavy_per_kg integer CHECK (heavy_per_kg >= 0),
  CHECK ((heavy_min IS NULL) = (heavy_per_kg IS NULL))
);

-- Tarifas oficiales de contado desde el 2026-08-01. heavy_per_kg es una
-- ESTIMACIÓN (heavy_min / 30 kg): Servientrega no la publica; hay que cotizarla.
INSERT INTO public.shipping_zones
  (zone, first_kg, extra_kg, heavy_min, heavy_per_kg) VALUES
  ('urbano',       7800,  3600, 21000,  700),
  ('zonal',       11500,  4400, 28500,  950),
  ('capital',     16950,  4750, 36900, 1230),
  ('nacional',    17550,  4850, 39000, 1300),
  ('territorial', 19500,  4950, 40500, 1350),
  ('especial',    34500, 12000,  NULL, NULL)
ON CONFLICT (zone) DO NOTHING;

-- Una sola fila.
CREATE TABLE IF NOT EXISTS public.shipping_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  light_max_kg integer NOT NULL DEFAULT 6 CHECK (light_max_kg >= 1),
  light_factor numeric NOT NULL DEFAULT 222 CHECK (light_factor > 0),
  heavy_factor numeric NOT NULL DEFAULT 400 CHECK (heavy_factor > 0),
  insurance_pct numeric NOT NULL DEFAULT 1 CHECK (insurance_pct BETWEEN 0 AND 100),
  light_insurance_min integer NOT NULL DEFAULT 800 CHECK (light_insurance_min >= 0),
  heavy_insurance_min integer NOT NULL DEFAULT 7000 CHECK (heavy_insurance_min >= 0),
  packing_cost integer NOT NULL DEFAULT 0 CHECK (packing_cost >= 0),
  margin_pct numeric NOT NULL DEFAULT 0 CHECK (margin_pct BETWEEN -100 AND 100),
  rounding integer NOT NULL DEFAULT 1000 CHECK (rounding >= 1),
  max_side_cm numeric NOT NULL DEFAULT 250 CHECK (max_side_cm > 0),
  max_weight_kg numeric NOT NULL DEFAULT 150 CHECK (max_weight_kg > 0)
);
INSERT INTO public.shipping_settings DEFAULT VALUES ON CONFLICT (id) DO NOTHING;

-- zone NULL = sin cobertura. `cost` deja de usarse; se conserva por si hay que volver atrás.
ALTER TABLE public.shipping_rates
  ADD COLUMN IF NOT EXISTS zone text REFERENCES public.shipping_zones (zone);

-- Solo entra la API con su clave secreta: RLS activado y sin políticas.
ALTER TABLE public.shipping_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipping_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.shipping_zones, public.shipping_settings FROM anon, authenticated;
GRANT SELECT, UPDATE ON public.shipping_zones, public.shipping_settings TO service_role;
