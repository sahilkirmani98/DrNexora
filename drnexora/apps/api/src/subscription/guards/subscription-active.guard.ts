// src/subscription/guards/subscription-active.guard.ts
import {
  Injectable,
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole, SubscriptionStatus } from '@prisma/client';
import type { Request } from 'express';
import { PrismaService } from '../../prisma/prisma.service';
import { SKIP_SUBSCRIPTION_CHECK_KEY } from '../decorators/skip-subscription-check.decorator';
import { IS_PUBLIC_KEY } from '../../common/guards/jwt-auth.guard';
import type { JwtPayload } from '../../common/types/jwt-payload.type';

/**
 * SubscriptionActiveGuard
 *
 * Enforces that a clinic's subscription is active before allowing access to
 * any clinic-scoped resource. Run globally AFTER JwtAuthGuard.
 *
 * Pass conditions (any one):
 *  1. Route is @Public()                        — unauthenticated routes
 *  2. Route is @SkipSubscriptionCheck()         — auth, subscription, health
 *  3. User is SUPER_ADMIN                       — platform admins bypass billing
 *  4. User has no clinicId (should not happen)  — safety pass-through
 *  5. Clinic subscription is in TRIAL and trial window is not yet expired
 *  6. Clinic subscription is ACTIVE and expiryDate is in the future
 *
 * Block conditions → HTTP 402 Payment Required:
 *  - Subscription is EXPIRED, SUSPENDED, or CANCELLED
 *  - Subscription is TRIAL but trialEndDate has passed
 *  - Subscription is ACTIVE but expiryDate has passed
 *
 * Registration: add to AppModule providers AFTER JwtAuthGuard:
 *   { provide: APP_GUARD, useClass: SubscriptionActiveGuard }
 */
@Injectable()
export class SubscriptionActiveGuard implements CanActivate {
  private readonly logger = new Logger(SubscriptionActiveGuard.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // ── Skip unauthenticated / public routes ──────────────────────────────
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    // ── Skip routes explicitly decorated with @SkipSubscriptionCheck() ────
    const skipCheck = this.reflector.getAllAndOverride<boolean>(
      SKIP_SUBSCRIPTION_CHECK_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (skipCheck) return true;

    const req = context
      .switchToHttp()
      .getRequest<Request & { user?: JwtPayload }>();

    const user = req.user;

    // No user means JwtAuthGuard did not populate — pass through (JWT guard
    // will handle the 401 before we get here on authenticated routes).
    if (!user) return true;

    // ── SUPER_ADMIN bypasses all subscription checks ───────────────────────
    if (user.role === UserRole.SUPER_ADMIN) return true;

    // ── Users without a clinicId (edge case: orphaned user) ───────────────
    if (!user.clinicId) return true;

    // ── Load subscription from DB ─────────────────────────────────────────
    const subscription = await this.prisma.subscription.findUnique({
      where: { clinicId: user.clinicId },
      select: {
        status: true,
        trialEndDate: true,
        expiryDate: true,
        planAmount: true,
      },
    });

    // No subscription record yet — should not happen after proper onboarding
    // but treat as blocked to be safe.
    if (!subscription) {
      this.logger.warn(
        `No subscription found for clinicId=${user.clinicId}; blocking access`,
      );
      this.throwPaymentRequired('No subscription found for this clinic. Contact support.');
    }

    const now = new Date();

    switch (subscription!.status) {
      case SubscriptionStatus.TRIAL:
        if (now <= subscription!.trialEndDate) return true;
        this.logger.log(
          `Trial expired for clinicId=${user.clinicId} at ${subscription!.trialEndDate.toISOString()}`,
        );
        this.throwPaymentRequired(
          `Your 7-day free trial ended on ${subscription!.trialEndDate.toLocaleDateString('en-IN')}. ` +
          `Please pay ₹${subscription!.planAmount}/month via UPI to activate your subscription.`,
        );
        break;

      case SubscriptionStatus.ACTIVE:
        if (subscription!.expiryDate && now <= subscription!.expiryDate) return true;
        this.logger.log(
          `Subscription expired for clinicId=${user.clinicId} at ${subscription!.expiryDate?.toISOString()}`,
        );
        this.throwPaymentRequired(
          `Your subscription expired on ` +
          `${subscription!.expiryDate?.toLocaleDateString('en-IN') ?? 'unknown date'}. ` +
          `Please renew by paying ₹${subscription!.planAmount}/month via UPI.`,
        );
        break;

      case SubscriptionStatus.SUSPENDED:
        this.throwPaymentRequired(
          'Your clinic account has been suspended. Please contact support.',
        );
        break;

      case SubscriptionStatus.EXPIRED:
        this.throwPaymentRequired(
          `Your subscription has expired. Please pay ₹${subscription!.planAmount}/month via UPI to reactivate.`,
        );
        break;

      case SubscriptionStatus.CANCELLED:
        this.throwPaymentRequired(
          'Your clinic subscription has been cancelled. Please contact support.',
        );
        break;

      default:
        this.throwPaymentRequired('Subscription status unknown. Contact support.');
    }

    // TypeScript unreachable — all branches above return or throw
    return false;
  }

  /**
   * Throws HTTP 402 Payment Required with a structured body.
   * Using HttpException directly since NestJS has no built-in 402.
   */
  private throwPaymentRequired(message: string): never {
    throw new HttpException(
      {
        statusCode: HttpStatus.PAYMENT_REQUIRED,
        error: 'Payment Required',
        message,
        upiId: '9149515497@upi',           // UPI VPA for payment
        planAmount: 999,
        currency: 'INR',
        supportEmail: 'support@drnexora.com',
      },
      HttpStatus.PAYMENT_REQUIRED,
    );
  }
}
