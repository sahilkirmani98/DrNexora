// src/subscription/admin-subscription.controller.ts
import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  HttpCode,
  HttpStatus,
  UseGuards,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import { UserRole, SubscriptionStatus, PaymentStatus } from '@prisma/client';
import { IsOptional, IsEnum } from 'class-validator';
import { SubscriptionService } from './subscription.service';
import { VerifyPaymentDto, RejectPaymentDto } from './dto/verify-payment.dto';
import {
  AdminActivateSubscriptionDto,
  AdminSetSubscriptionStatusDto,
  AdminExtendTrialDto,
} from './dto/activate-subscription.dto';
import { SkipSubscriptionCheck } from './decorators/skip-subscription-check.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../auth/roles.guard';
import { RolesGuard } from '../auth/roles.guard';
import type { JwtPayload } from '../common/types/jwt-payload.type';

// ── Query DTO ─────────────────────────────────────────────────────────────────

class ListSubscriptionsQuery {
  @IsOptional()
  @IsEnum(SubscriptionStatus)
  status?: SubscriptionStatus;
}

class ListPaymentsQuery {
  @IsOptional()
  @IsEnum(PaymentStatus)
  status?: PaymentStatus;
}

// ── Controller ────────────────────────────────────────────────────────────────

/**
 * AdminSubscriptionController
 *
 * All routes require SUPER_ADMIN role. Mounted at /admin/subscriptions.
 *
 * @SkipSubscriptionCheck() — admin routes must never be gated by subscription
 * status (admin can't be locked out when managing subscriptions).
 */
@SkipSubscriptionCheck()
@UseGuards(RolesGuard)
@Roles(UserRole.SUPER_ADMIN)
@Controller('admin/subscriptions')
export class AdminSubscriptionController {
  constructor(private readonly subscriptionService: SubscriptionService) {}

  // ── GET /admin/subscriptions ───────────────────────────────────────────────

  /**
   * Lists all clinic subscriptions with pagination.
   * Filter by status: ?status=TRIAL|ACTIVE|EXPIRED|SUSPENDED|CANCELLED
   */
  @Get()
  async listSubscriptions(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('pageSize', new DefaultValuePipe(25), ParseIntPipe) pageSize: number,
    @Query() query: ListSubscriptionsQuery,
  ) {
    return this.subscriptionService.adminListSubscriptions(
      page,
      pageSize,
      query.status,
    );
  }

  // ── GET /admin/subscriptions/:clinicId ─────────────────────────────────────

  /**
   * Returns a single clinic's subscription details plus full payment history.
   */
  @Get(':clinicId')
  async getClinicSubscription(@Param('clinicId') clinicId: string) {
    return this.subscriptionService.adminGetClinicSubscription(clinicId);
  }

  // ── POST /admin/subscriptions/:clinicId/activate ───────────────────────────

  /**
   * Manually activates or extends a clinic's subscription.
   * Used for complimentary access, manual verification of offline payments,
   * or admin corrections.
   *
   * Body: { durationDays?: number (default 30), activationDate?: ISO string, notes?: string }
   */
  @Post(':clinicId/activate')
  @HttpCode(HttpStatus.OK)
  async activateSubscription(
    @Param('clinicId') clinicId: string,
    @CurrentUser() admin: JwtPayload,
    @Body() dto: AdminActivateSubscriptionDto,
  ) {
    return this.subscriptionService.adminActivate(clinicId, admin.sub, dto);
  }

  // ── PATCH /admin/subscriptions/:clinicId/status ────────────────────────────

  /**
   * Sets subscription status to SUSPENDED, CANCELLED, EXPIRED, or TRIAL.
   * For ACTIVE transitions, use /activate (it computes the correct expiryDate).
   *
   * Body: { status: SubscriptionStatus, reason?: string }
   */
  @Patch(':clinicId/status')
  async setSubscriptionStatus(
    @Param('clinicId') clinicId: string,
    @CurrentUser() admin: JwtPayload,
    @Body() dto: AdminSetSubscriptionStatusDto,
  ) {
    return this.subscriptionService.adminSetStatus(clinicId, admin.sub, dto);
  }

  // ── POST /admin/subscriptions/:clinicId/extend-trial ──────────────────────

  /**
   * Extends the trial window for a clinic that is still in TRIAL status.
   * Body: { additionalDays: number (1–30), reason?: string }
   */
  @Post(':clinicId/extend-trial')
  @HttpCode(HttpStatus.OK)
  async extendTrial(
    @Param('clinicId') clinicId: string,
    @CurrentUser() admin: JwtPayload,
    @Body() dto: AdminExtendTrialDto,
  ) {
    return this.subscriptionService.adminExtendTrial(clinicId, admin.sub, dto);
  }

  // ── GET /admin/subscriptions/payments/all ─────────────────────────────────

  /**
   * Lists all payment records across all clinics.
   * Filter by status: ?status=PENDING|VERIFIED|FAILED|REFUNDED
   *
   * Path is /payments/all to avoid clash with /:clinicId.
   */
  @Get('payments/all')
  async listAllPayments(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('pageSize', new DefaultValuePipe(25), ParseIntPipe) pageSize: number,
    @Query() query: ListPaymentsQuery,
  ) {
    return this.subscriptionService.adminListPayments(page, pageSize, query.status);
  }

  // ── PATCH /admin/subscriptions/payments/:paymentId/verify ─────────────────

  /**
   * Verifies a PENDING payment record.
   * Extends the clinic's subscription by 30 days from activationDate.
   *
   * Body: { notes?: string, activationDate?: ISO string }
   */
  @Patch('payments/:paymentId/verify')
  async verifyPayment(
    @Param('paymentId') paymentId: string,
    @CurrentUser() admin: JwtPayload,
    @Body() dto: VerifyPaymentDto,
  ) {
    return this.subscriptionService.verifyPayment(paymentId, admin.sub, dto);
  }

  // ── PATCH /admin/subscriptions/payments/:paymentId/reject ─────────────────

  /**
   * Rejects a PENDING payment record.
   * Subscription status is NOT changed; the clinic must resubmit.
   *
   * Body: { reason: string }
   */
  @Patch('payments/:paymentId/reject')
  async rejectPayment(
    @Param('paymentId') paymentId: string,
    @CurrentUser() admin: JwtPayload,
    @Body() dto: RejectPaymentDto,
  ) {
    return this.subscriptionService.rejectPayment(paymentId, admin.sub, dto);
  }

  // ── POST /admin/subscriptions/sweep/expire ────────────────────────────────

  /**
   * Manually triggers the expiry sweep.
   * In production, this is called by a cron job; this endpoint allows
   * on-demand execution (e.g. for testing or manual enforcement).
   */
  @Post('sweep/expire')
  @HttpCode(HttpStatus.OK)
  async triggerExpirySweep() {
    return this.subscriptionService.runExpirySweep();
  }

  // ── POST /admin/subscriptions/:clinicId/init-trial ────────────────────────

  /**
   * Manually initialises a trial subscription for a clinic that was
   * created before this billing system was deployed (backfill route).
   *
   * For new clinics, call SubscriptionService.initTrial() from the
   * clinic creation flow instead.
   */
  @Post(':clinicId/init-trial')
  @HttpCode(HttpStatus.CREATED)
  async initTrial(@Param('clinicId') clinicId: string) {
    return this.subscriptionService.initTrial(clinicId);
  }
}
