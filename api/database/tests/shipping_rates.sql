-- Prueba de las tarifas de envío. Corre en la misma base desechable.
\set ON_ERROR_STOP on
\i /db/migrations/20261230_shipping_and_consent.sql

DO $$ BEGIN
  ASSERT (SELECT count(*) FROM public.shipping_rates) = 33, 'deben existir 33 destinos';
  ASSERT (SELECT count(*) FROM public.shipping_rates WHERE cost IS NOT NULL) = 0,
    'ninguna tarifa viene inventada';
  ASSERT (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.shipping_rates'::regclass),
    'RLS debe estar activado';
  ASSERT NOT has_table_privilege('anon', 'public.shipping_rates', 'SELECT'),
    'la clave pública no debe leer la tabla';
  ASSERT has_table_privilege('service_role', 'public.shipping_rates', 'UPDATE'),
    'la API debe poder cambiar tarifas';
END $$;

UPDATE public.shipping_rates SET cost = 25000 WHERE department = 'Antioquia';
\i /db/migrations/20261230_shipping_and_consent.sql

DO $$ BEGIN
  ASSERT (SELECT count(*) FROM public.shipping_rates) = 33, 'repetirla no duplica destinos';
  ASSERT (SELECT cost FROM public.shipping_rates WHERE department = 'Antioquia') = 25000,
    'repetirla no borra tarifas';
  BEGIN
    UPDATE public.shipping_rates SET cost = -1 WHERE department = 'Antioquia';
    ASSERT false, 'una tarifa negativa debe rechazarse';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END $$;
\echo 'OK: tarifas de envío'
