// src/scheduler/scheduler.service.ts
/**
 * Daily subscription expiry sweep.
 * Runs at 01:00 Asia/Kolkata every day.
 * Marks TRIAL subscriptions as EXPIRED if their trialEndDate has passed,
 * and marks ACTIVE subscriptions as EXPIRED if expiryDate has passed.
 */
import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { SubscriptionStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SchedulerService {
  private readonly logger = new Logger(SchedulerService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ── Daily sweep at 01:00 ──────────────────────────────────────────────────

  @Cron('0 1 * * *', { timeZone: 'Asia/Kolkata' })
  async runDailyExpiryCheck(): Promise<void> {
    this.logger.log('▶ Subscription expiry sweep starting…');
    const { expired } = await this.expireSubscriptions();
    this.logger.log(`✓ Sweep complete — ${expired} subscription(s) expired`);
  }

  // ── Core sweep logic (also callable on-demand) ───────────────────────────

  async expireSubscriptions(): Promise<{ expired: number }> {
    const now = new Date();

    // 1. Expire elapsed trials
    const trialResult = await this.prisma.subscription.updateMany({
      where: {
        status:       SubscriptionStatus.TRIAL,
        trialEndDate: { lt: now },
      },
      data: { status: SubscriptionStatus.EXPIRED },
    });

    // 2. Expire elapsed active subscriptions
    const activeResult = await this.prisma.subscription.updateMany({
      where: {
        status:     SubscriptionStatus.ACTIVE,
        expiryDate: { lt: now },
      },
      data: { status: SubscriptionStatus.EXPIRED },
    });

    return { expired: trialResult.count + activeResult.count };
  }
}
