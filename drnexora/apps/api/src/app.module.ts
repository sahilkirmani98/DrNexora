// src/app.module.ts
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';

// Env validation
import { validateEnv } from './config/env.validation';

// Core modules
import { PrismaModule }        from './prisma/prisma.module';
import { AuthModule }          from './auth/auth.module';
import { MedicinesModule }     from './medicines/medicines.module';
import { PrescriptionsModule } from './prescriptions/prescriptions.module';
import { ConsultationsModule } from './consultations/consultations.module';
import { ClinicsModule }       from './clinics/clinics.module';
import { PatientsModule }      from './patients/patients.module';
import { UsersModule }         from './users/users.module';
import { AppointmentsModule }  from './appointments/appointments.module';
import { SubscriptionModule }  from './subscription/subscription.module';

// Priority 2 modules
import { AuditModule }         from './audit/audit.module';
import { QueueModule }         from './queue/queue.module';
import { ReportsModule }       from './reports/reports.module';
import { SchedulerModule }     from './scheduler/scheduler.module';
import { PdfModule }           from './pdf/pdf.module';

// Global guards
import { JwtAuthGuard }             from './common/guards/jwt-auth.guard';
import { RolesGuard }               from './auth/roles.guard';
import { SubscriptionActiveGuard }  from './subscription/guards/subscription-active.guard';
import { HealthController }         from './common/health.controller';

@Module({
  imports: [
    // ── Config — validate env vars at startup, fail fast if missing ──────────
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      validate: validateEnv,
    }),

    // ── Rate limiting: 300 req/min per IP ────────────────────────────────────
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 300 }]),

    // ── Infrastructure ───────────────────────────────────────────────────────
    PrismaModule,
    AuditModule,          // @Global — must be early so interceptors inject cleanly
    PdfModule,

    // ── Domain modules ───────────────────────────────────────────────────────
    AuthModule,
    MedicinesModule,
    PrescriptionsModule,
    ConsultationsModule,
    ClinicsModule,
    PatientsModule,
    UsersModule,
    AppointmentsModule,
    SubscriptionModule,
    QueueModule,
    ReportsModule,

    // ── Scheduler — registers @Cron() decorators (ScheduleModule.forRoot inside) ─
    SchedulerModule,
  ],
  controllers: [HealthController],
  providers: [
    // Guard order matters: Throttler → JWT → Roles → Subscription
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: SubscriptionActiveGuard },
  ],
})
export class AppModule {}
