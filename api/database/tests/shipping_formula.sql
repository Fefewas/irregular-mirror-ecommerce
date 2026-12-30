-- Prueba de la fórmula de envío. Corre en la misma base desechable.
\set ON_ERROR_STOP on
\i /db/migrations/20261231_shipping_formula.sql

DO $$ BEGIN
  ASSERT (SELECT count(*) FROM public.shipping_zones) = 6, 'deben existir 6 trayectos';
  ASSERT (SELECT count(*) FROM public.shipping_settings) = 1, 'debe haber una fila de ajustes';
  ASSERT (SELECT count(*) FROM public.shipping_rates WHERE zone IS NOT NULL) = 0,
    'ningún departamento trae trayecto asignado';
  ASSERT (SELECT bool_and(relrowsecurity) FROM pg_class
          WHERE oid IN ('public.shipping_zones'::regclass, 'public.shipping_settings'::regclass)),
    'RLS debe estar activado';
  ASSERT NOT has_table_privilege('anon', 'public.shipping_settings', 'SELECT'),
    'la clave pública no debe leer los ajustes';
  ASSERT has_table_privilege('service_role', 'public.shipping_zones', 'UPDATE'),
    'la API debe poder cambiar tarifas';
END $$;

UPDATE public.shipping_zones SET heavy_per_kg = 999 WHERE zone = 'nacional';
UPDATE public.shipping_settings SET margin_pct = 5;
UPDATE public.shipping_rates SET zone = 'nacional' WHERE department = 'Antioquia';
\i /db/migrations/20261231_shipping_formula.sql

DO $$ BEGIN
  ASSERT (SELECT heavy_per_kg FROM public.shipping_zones WHERE zone = 'nacional') = 999,
    'repetirla no borra tarifas';
  ASSERT (SELECT margin_pct FROM public.shipping_settings) = 5, 'repetirla no borra ajustes';
  ASSERT (SELECT zone FROM public.shipping_rates WHERE department = 'Antioquia') = 'nacional',
    'repetirla no borra trayectos';
  BEGIN
    INSERT INTO public.shipping_settings (id) VALUES (false);
    ASSERT false, 'no puede haber una segunda fila de ajustes';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE public.shipping_zones SET heavy_min = NULL WHERE zone = 'urbano';
    ASSERT false, 'las dos tarifas de caja pesada van juntas';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE public.shipping_rates SET zone = 'inventado' WHERE department = 'Cauca';
    ASSERT false, 'un trayecto inexistente debe rechazarse';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  BEGIN
    UPDATE public.products SET package_weight_kg = 0;
    ASSERT false, 'un peso de cero debe rechazarse';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END $$;
\echo 'OK: fórmula de envío'
