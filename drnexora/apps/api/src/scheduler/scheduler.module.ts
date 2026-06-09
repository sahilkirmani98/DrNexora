// src/scheduler/scheduler.module.ts
import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { SchedulerService } from './scheduler.service';
import { PrismaModule } from '../prisma/prisma.module';

/**
 * SchedulerModule
 *
 * Registers @nestjs/schedule globally via ScheduleModule.forRoot().
 * Without this, @Cron() decorators are silently ignored and the daily
 * subscription expiry sweep never fires.
 *
 * The sweep runs at 01:00 Asia/Kolkata daily and marks expired
 * TRIAL and ACTIVE subscriptions as EXPIRED.
 */
@Module({
  imports: [
    ScheduleModule.forRoot(),   // ← REQUIRED: activates all @Cron() decorators
    PrismaModule,
  ],
  providers: [SchedulerService],
  exports:   [SchedulerService],
})
export class SchedulerModule {}
