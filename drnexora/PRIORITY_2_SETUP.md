# DrNexora — Priority 2 Implementation

Complete implementation of all Priority 2 features on top of the Priority 1 codebase.

---

## What's New

### Backend (`apps/api`)

| Feature | Module | Endpoints |
|---------|--------|-----------|
| Prescription PDF | `src/pdf/` | `GET /prescriptions/:id/pdf` |
| Walk-in Queue | `src/queue/` | `GET/POST /queue`, `POST /queue/call-next`, `PATCH /queue/:id/status`, `DELETE /queue/:id`, `GET /queue/stats` |
| Template CRUD | `src/prescriptions/prescription-templates.controller.ts` | `GET/POST/PATCH/DELETE /prescription-templates`, `POST /prescription-templates/:id/apply` |
| Medicine Admin | `src/medicines/medicines-admin.controller.ts` | `GET/POST/PATCH/DELETE /admin/medicines` |
| Audit Log | `src/audit/` | `GET /admin/audit-logs` |
| Reports | `src/reports/` | `GET /reports/summary`, `/prescriptions-per-day`, `/prescriptions-per-doctor`, `/patient-visits`, `/top-medicines` |
| Swagger/OpenAPI | `src/main.ts` | `GET /api/docs` (dev only) |
| Health check | `src/common/health.controller.ts` | `GET /health` (already existed, unchanged) |
| Cron scheduler | `src/scheduler/` | Daily 01:00 IST sweep — expires stale subscriptions |

### Frontend (`apps/web`)

| Feature | File | Route |
|---------|------|-------|
| Queue page | `src/features/queue/components/QueuePage.tsx` | `/queue` |
| Reports/Analytics | `src/features/reports/components/ReportsPage.tsx` | `/reports` |
| Clinic Admin panel | `src/features/admin/components/ClinicAdminPage.tsx` | `/admin` |
| PDF download button | `StatusBar.tsx` (updated) | Shown after finalization |
| Updated sidebar | `AppShell.tsx` | Queue / Reports / Admin nav items (role-gated) |

---

## Database Migration

A new migration adds `queue_entries` and `audit_logs` tables:

```bash
cd apps/api
pnpm db:migrate
# or in production:
pnpm db:migrate:deploy
```

Migration file: `prisma/migrations/20260608000000_priority2/migration.sql`

New Prisma models: `QueueEntry`, `AuditLog`
New enums: `QueueStatus`, `AuditAction`

---

## New Dependencies

```bash
# API
pnpm add pdfkit @nestjs/swagger @nestjs/schedule
pnpm add -D @types/pdfkit
```

Already specified in `apps/api/package.json` — a fresh `pnpm install` picks them up automatically.

---

## Swagger UI

Available at **http://localhost:4000/api/docs** in development.

- Click **Authorize**, paste `Bearer <your_jwt>` from `POST /api/v1/auth/login`
- All endpoints are annotated with `@ApiOperation`, `@ApiTags`, `@ApiBearerAuth`
- Disabled in `NODE_ENV=production` to avoid exposing the schema

---

## Queue Module

Token-based walk-in queue scoped per clinic, reset daily.

```
POST   /api/v1/queue              — add patient, returns assigned token
GET    /api/v1/queue              — today's full queue
GET    /api/v1/queue/stats        — { WAITING, CALLED, IN_PROGRESS, DONE, SKIPPED }
POST   /api/v1/queue/call-next    — calls next WAITING (or ?entryId= for specific)
PATCH  /api/v1/queue/:id/status   — update status (CALLED → IN_PROGRESS → DONE / SKIPPED)
DELETE /api/v1/queue/:id          — remove a WAITING entry
```

---

## PDF Generation

Server-side PDF using **PDFKit** (no Puppeteer / headless browser needed).

```
GET /api/v1/prescriptions/:id/pdf
```

Requires JWT. Returns `application/pdf` with `Content-Disposition: attachment`.

Layout includes:
- Clinic header + doctor registration info
- Patient block (name, UHID, age/gender, allergy warning)
- ℞ symbol, diagnosis, chief complaints
- Medicine table (M-A-N dosage, timing, duration, instructions)
- Advice + follow-up block
- Doctor signature block
- Branded footer

Frontend: **↓ PDF** button appears in StatusBar immediately after a prescription is finalized.

---

## Prescription Template CRUD

Extended from read-only list to full CRUD:

```
GET    /api/v1/prescription-templates         — list (sorted by usageCount desc)
POST   /api/v1/prescription-templates         — create
PATCH  /api/v1/prescription-templates/:id     — update
DELETE /api/v1/prescription-templates/:id     — delete
POST   /api/v1/prescription-templates/:id/apply — increment usageCount, return template
```

---

## Medicine Admin (CLINIC_ADMIN only)

```
GET    /api/v1/admin/medicines                       — list (add ?includeInactive=true)
POST   /api/v1/admin/medicines                       — create
PATCH  /api/v1/admin/medicines/:id                   — update (name, type, isActive, etc.)
DELETE /api/v1/admin/medicines/:id                   — soft-deactivate (sets isActive=false)
```

All write operations emit an `AuditLog` entry automatically.

---

## Audit Log

Every medicine create/update/deactivate writes to `audit_logs`.
Extend to other resources by injecting `AuditService` and calling `audit.log(ctx, action, resource, id, before, after)`.

Admin query endpoint:
```
GET /api/v1/admin/audit-logs?resource=medicine&userId=xxx&limit=50&offset=0
```

---

## Cron Scheduler

`SchedulerService.runDailyExpiryCheck()` fires at **01:00 Asia/Kolkata** every day.

It calls `expireSubscriptions()` which:
1. Sets `TRIAL → EXPIRED` where `trialEndDate < now`
2. Sets `ACTIVE → EXPIRED` where `expiryDate < now`

You can also trigger it on demand:
```ts
// Inject SchedulerService and call:
await schedulerService.expireSubscriptions();
```

---

## Reports API

All endpoints accept a `?days=30` query parameter (default 30).

```
GET /api/v1/reports/summary                   — today's visits, month Rx, unique patients, active queue
GET /api/v1/reports/prescriptions-per-day     — [{ day, count }]
GET /api/v1/reports/prescriptions-per-doctor  — [{ doctorId, name, count }]
GET /api/v1/reports/patient-visits            — { totalVisits, uniquePatients, days }
GET /api/v1/reports/top-medicines             — [{ rank, medicineId, name, count }]
```

---

## Environment Variables

No new variables required. All existing `.env` values from Priority 1 apply.

---

## Running the Full Stack

```bash
# From repo root
pnpm install
docker-compose up -d          # Postgres + Redis
cd apps/api && pnpm db:migrate:deploy && pnpm db:seed
pnpm dev                      # Turborepo starts both API (4000) and web (5173)
```

API:     http://localhost:4000/api/v1  
Swagger: http://localhost:4000/api/docs  
Web:     http://localhost:5173
