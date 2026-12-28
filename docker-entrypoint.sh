#!/bin/sh
set -e

# Generate a session secret on the first start and keep it with the data.
if [ -z "$AUTH_SECRET" ]; then
  if [ ! -s data/auth-secret ]; then
    node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('base64'))" > data/auth-secret
  fi
  AUTH_SECRET="$(cat data/auth-secret)"
  export AUTH_SECRET
fi

npx prisma migrate deploy

# Load the demo data only once. The admin password is printed in the logs.
if [ ! -f data/.seeded ]; then
  NODE_ENV=development ALLOW_DEMO_SEED=true npm run db:seed
  touch data/.seeded
fi

exec npx next start -H 0.0.0.0
