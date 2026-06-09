# DrNexora — Healthcare SaaS

A prescription management system for doctors. Built with NestJS, Prisma, PostgreSQL, React, and Vite.

## Quick Start

```bash
# 1. Copy and configure environment
cp .env.example .env
# Edit .env — set secure JWT_SECRET and JWT_REFRESH_SECRET

# 2. Install dependencies
pnpm install

# 3. Start PostgreSQL
docker compose up -d

# 4. Generate Prisma client
pnpm prisma generate

# 5. Run migrations
pnpm prisma migrate dev

# 6. Seed the database
pnpm prisma db seed

# 7. Start all services
pnpm dev
```

After setup:
- **Web** → http://localhost:5173  
- **API** → http://localhost:4000/api/v1  
- **Login** → `dr.aditya@nexorahealth.in` / `Nexora@2025!`

## Structure

```
drnexora/
├── apps/
│   ├── api/          # NestJS backend (port 4000)
│   └── web/          # React + Vite frontend (port 5173)
├── prisma/
│   ├── schema.prisma
│   └── seed.ts
├── packages/
│   └── shared/       # Shared utilities
├── docker-compose.yml
├── turbo.json
└── pnpm-workspace.yaml
```

## Key Fix: MedicineRoute

`MedicineRoute` enum was missing from `apps/web/src/features/prescription/types/index.ts`.  
The backend DTO (`medicine-response.dto.ts`) and Prisma schema both define it; the frontend
now mirrors it exactly, resolving TypeScript errors in components that consume `medicine.route`
and `prescriptionItem.route`.
