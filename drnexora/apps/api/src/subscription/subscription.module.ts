// src/subscription/subscription.module.ts
import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { SubscriptionService } from './subscription.service';
import { SubscriptionController } from './subscription.controller';
import { AdminSubscriptionController } from './admin-subscription.controller';
import { SubscriptionActiveGuard } from './guards/subscription-active.guard';

/**
 * SubscriptionModule
 *
 * Exports:
 *  - SubscriptionService  — consumed by clinic-creation flows and the cron sweep
 *  - SubscriptionActiveGuard — registered globally in AppModule
 *
 * Registration in AppModule:
 *
 *   imports: [ ..., SubscriptionModule ],
 *   providers: [
 *     { provide: APP_GUARD, useClass: ThrottlerGuard },
 *     { provide: APP_GUARD, useClass: JwtAuthGuard },
 *     { provide: APP_GUARD, useClass: SubscriptionActiveGuard },  ← add AFTER JwtAuthGuard
 *   ]
 */
@Module({
  imports: [PrismaModule],
  controllers: [SubscriptionController, AdminSubscriptionController],
  providers: [SubscriptionService, SubscriptionActiveGuard],
  exports: [SubscriptionService, SubscriptionActiveGuard],
})
export class SubscriptionModule {}
