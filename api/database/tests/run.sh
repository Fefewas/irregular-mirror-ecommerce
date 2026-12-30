#!/bin/sh
# Corre las pruebas SQL en un Postgres desechable y sin red. Nunca toca Supabase.
# APPLY_STOCK=0 y APPLY_STATUS=0 omiten cada migración de inventario, para ver fallar la prueba.
set -eu
dir=$(cd "$(dirname "$0")/.." && pwd)
name=irregular-sql-test-$$
docker run -d --rm --name "$name" --network none -e POSTGRES_PASSWORD=test \
  -v "$dir":/db:ro postgres:17-alpine >/dev/null
trap 'docker stop "$name" >/dev/null' EXIT
# Por TCP: el servidor temporal de inicialización solo escucha en el socket.
until docker exec "$name" pg_isready -q -h 127.0.0.1; do sleep 1; done
docker exec "$name" psql -q -U postgres -v ON_ERROR_STOP=1 \
  -v apply_stock="${APPLY_STOCK:-1}" -v apply_status="${APPLY_STATUS:-1}" \
  -f /db/tests/stock_on_payment.sql -f /db/tests/stock_on_status.sql \
  -f /db/tests/shipping_rates.sql -f /db/tests/shipping_formula.sql
