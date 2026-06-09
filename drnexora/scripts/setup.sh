#!/usr/bin/env bash
# scripts/setup.sh — one-shot local dev bootstrap
set -euo pipefail

echo ""
echo "╔══════════════════════════════════════╗"
echo "║   DrNexora — Local Setup             ║"
echo "╚══════════════════════════════════════╝"
echo ""

# ── 1. Copy env files ──────────────────────────────────────────────────────────
if [ ! -f .env ]; then
  cp .env.example .env
  echo "✓ Created .env from .env.example"
  echo "  ⚠  Edit .env and set real JWT secrets before running!"
else
  echo "  .env already exists — skipping"
fi

if [ ! -f apps/api/.env ]; then
  cp .env.example apps/api/.env
  echo "✓ Created apps/api/.env"
fi

if [ ! -f apps/web/.env ]; then
  cp apps/web/.env.example apps/web/.env
  echo "✓ Created apps/web/.env"
fi

# ── 2. Install dependencies ────────────────────────────────────────────────────
echo ""
echo "Installing dependencies..."
pnpm install
echo "✓ Dependencies installed"

# ── 3. Start PostgreSQL ────────────────────────────────────────────────────────
echo ""
echo "Starting Docker services..."
docker compose up -d
echo "✓ PostgreSQL started"

# ── 4. Wait for Postgres ───────────────────────────────────────────────────────
echo ""
echo "Waiting for PostgreSQL to be ready..."
for i in {1..30}; do
  if docker exec drnexora_postgres pg_isready -U postgres -d drnexora_dev > /dev/null 2>&1; then
    echo "✓ PostgreSQL is ready"
    break
  fi
  if [ "$i" -eq 30 ]; then
    echo "✗ PostgreSQL did not become ready in time"
    exit 1
  fi
  sleep 1
done

# ── 5. Prisma generate + migrate + seed ───────────────────────────────────────
echo ""
echo "Running Prisma generate..."
pnpm prisma:generate
echo "✓ Prisma client generated"

echo ""
echo "Running database migrations..."
pnpm prisma:migrate
echo "✓ Migrations applied"

echo ""
echo "Seeding database..."
pnpm prisma:seed
echo "✓ Database seeded"

# ── Done ───────────────────────────────────────────────────────────────────────
echo ""
echo "╔══════════════════════════════════════════════════════╗"
echo "║   Setup complete! Run: pnpm dev                      ║"
echo "║                                                      ║"
echo "║   API  → http://localhost:4000/api/v1               ║"
echo "║   Web  → http://localhost:5173                       ║"
echo "║                                                      ║"
echo "║   Login: dr.aditya@nexorahealth.in / Nexora@2025!   ║"
echo "╚══════════════════════════════════════════════════════╝"
echo ""
