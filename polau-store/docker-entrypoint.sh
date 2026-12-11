#!/bin/sh
set -e

echo "[start] applying database migrations…"
node scripts/migrate.mjs

echo "[start] seeding catalog (only adds missing products)…"
node scripts/seed.mjs

echo "[start] starting web server on port ${PORT:-3000}"
exec node node_modules/next/dist/bin/next start -H 0.0.0.0 -p "${PORT:-3000}"
