# DrNexora — Priority 1 Implementation Guide

## What Was Built in This Update

### Backend (NestJS)
| Module | Files Added | Status |
|--------|------------|--------|
| **Clinics** | `clinics.{service,controller,module}.ts` + DTOs | ✅ NEW |
| **Patients** | `patients.{service,controller,module}.ts` + DTOs | ✅ NEW |
| **Users/Staff** | `users.{service,controller,module}.ts` + DTOs | ✅ NEW |
| **Appointments** | `appointments.{service,controller,module}.ts` + DTOs | ✅ NEW |
| **Subscription** | Merged from `drnexora-subscription-backend.zip` | ✅ MERGED |
| **AppModule** | RolesGuard + SubscriptionActiveGuard globally applied | ✅ FIXED |
| **Health Check** | `GET /api/v1/health` — DB connectivity probe | ✅ NEW |
| **Prisma Schema** | Merged: Subscription + PaymentRecord + Appointment models | ✅ FIXED |
| **Migrations** | Baseline migration `20260101000000_init` — all tables | ✅ NEW |

### Frontend (React)
| Module | Files Added | Status |
|--------|------------|--------|
| **Auth Store** | Zustand store with token persistence | ✅ NEW |
| **Login Page** | Full login form with error handling | ✅ NEW |
| **Router** | react-router-dom v6, protected routes | ✅ NEW |
| **App Shell** | Sidebar layout with navigation | ✅ NEW |
| **Dashboard** | Role-aware welcome page + quick actions | ✅ NEW |
| **Patients Page** | List, search, register new patient form | ✅ NEW |
| **Consultation Page** | Fetches patient+doctor, loads prescription engine | ✅ WIRED |
| **Subscription Banner** | Trial countdown + UPI payment submission | ✅ NEW |
| **App.tsx** | Replaced hardcoded demo with real BrowserRouter + QueryClient | ✅ FIXED |
| **index.css** | Syne + DM Sans Google Fonts import | ✅ FIXED |

---

## First-Time Setup

### 1. Install dependencies
```bash
pnpm install
```

### 2. Configure environment
```bash
# Copy and fill in
cp apps/api/.env.example apps/api/.env

# Required values:
DATABASE_URL=postgresql://drnexora:password@localhost:5432/drnexora
JWT_SECRET=<openssl rand -base64 48>
JWT_REFRESH_SECRET=<openssl rand -base64 48>
PORT=4000
CORS_ORIGIN=http://localhost:5173
```

### 3. Start the database
```bash
pnpm docker:up
```

### 4. Run migrations
```bash
pnpm prisma:migrate
# When prompted for migration name, press Enter (uses existing migration)
```

Or apply directly to an existing DB:
```bash
pnpm --filter @drnexora/api exec prisma migrate deploy
```

### 5. Seed the database
```bash
pnpm prisma:seed
```
This creates:
- 1 clinic with admin user (`admin@demo.clinic` / `Admin@1234`)
- 1 doctor (`doctor@demo.clinic` / `Doctor@1234`)
- Medicine catalogue with `searchTokens` populated

### 6. Start development servers
```bash
pnpm dev
```
- API: http://localhost:4000/api/v1
- Web: http://localhost:5173
- Health: http://localhost:4000/api/v1/health

---

## Production Deployment

```bash
# Fill in .env.production
cp .env.production.example .env.production

# Build and start
docker compose -f docker-compose.prod.yml --env-file .env.production up -d

# Run migrations in production
docker compose -f docker-compose.prod.yml exec api pnpm prisma migrate deploy
```

---

## API Endpoints Added

### Clinics (SUPER_ADMIN only)
```
POST   /api/v1/clinics          — onboard clinic + admin user + start trial
GET    /api/v1/clinics          — list all clinics
GET    /api/v1/clinics/:id      — clinic details
PATCH  /api/v1/clinics/:id      — update settings
```

### Patients
```
POST   /api/v1/patients         — register patient (auto-generates UHID)
GET    /api/v1/patients?q=      — search / list
GET    /api/v1/patients/:id     — patient detail
PATCH  /api/v1/patients/:id     — update
DELETE /api/v1/patients/:id     — soft delete (CLINIC_ADMIN only)
```

### Users / Staff
```
POST   /api/v1/users            — add staff member
GET    /api/v1/users            — list clinic staff
GET    /api/v1/users/:id
PATCH  /api/v1/users/:id
DELETE /api/v1/users/:id        — deactivate
```

### Appointments
```
POST   /api/v1/appointments
GET    /api/v1/appointments?doctorId=&date=
GET    /api/v1/appointments/:id
PATCH  /api/v1/appointments/:id
POST   /api/v1/appointments/:id/cancel
```

### Subscription (inherited from subscription module)
```
GET    /api/v1/subscription/status
POST   /api/v1/subscription/payment/submit
GET    /api/v1/admin/subscriptions          (SUPER_ADMIN)
PATCH  /api/v1/admin/subscriptions/:id/verify
PATCH  /api/v1/admin/subscriptions/:id/reject
```

### Health
```
GET    /api/v1/health
```

---

## Security Fixes Applied
- `RolesGuard` is now registered as `APP_GUARD` globally — all write endpoints enforce roles
- `SubscriptionActiveGuard` registered globally after `JwtAuthGuard` — HTTP 402 on expired clinics
- New write endpoints (patients, users, appointments) all use `@Roles()` and `@RequireSameClinic()`

---

## What Is Still Missing (Priority 2)
- Password reset / forgot password email flow
- Prescription PDF generation
- Queue management module
- Prescription templates CRUD
- Medicine admin CRUD
- Audit logs
- Swagger/OpenAPI docs
