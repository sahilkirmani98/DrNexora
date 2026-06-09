// src/subscription/subscription.controller.ts
import {
  Controller,
  Get,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { SubscriptionService } from './subscription.service';
import { SubmitPaymentDto } from './dto/submit-payment.dto';
import { SkipSubscriptionCheck } from './decorators/skip-subscription-check.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles, RequireSameClinic } from '../auth/roles.guard';
import { RolesGuard } from '../auth/roles.guard';
import type { JwtPayload } from '../common/types/jwt-payload.type';

/**
 * SubscriptionController — clinic-facing endpoints
 *
 * All routes are under /subscription and operate on the authenticated
 * user's own clinic. No :clinicId parameter — the clinicId comes from
 * the JWT payload to prevent cross-clinic data access.
 *
 * @SkipSubscriptionCheck() is applied at the class level so that clinics
 * with expired subscriptions can still check their status and submit
 * payments to reactivate.
 */
@SkipSubscriptionCheck()   // Expired clinics must still reach these endpoints
@UseGuards(RolesGuard)
@Controller('subscription')
export class SubscriptionController {
  constructor(private readonly subscriptionService: SubscriptionService) {}

  // ── GET /subscription/status ───────────────────────────────────────────────

  /**
   * Returns the current subscription status for the authenticated user's clinic.
   * Includes trial window, paid window, days remaining, and payment instructions.
   *
   * Accessible to all authenticated clinic roles.
   */
  @Get('status')
  @Roles(
    UserRole.CLINIC_ADMIN,
    UserRole.DOCTOR,
    UserRole.NURSE,
    UserRole.RECEPTIONIST,
    UserRole.PHARMACIST,
    UserRole.LAB_TECHNICIAN,
  )
  async getStatus(@CurrentUser() user: JwtPayload) {
    return this.subscriptionService.getStatus(user.clinicId);
  }

  // ── POST /subscription/payment ─────────────────────────────────────────────

  /**
   * Clinic staff submits a UPI payment transaction ID for admin verification.
   *
   * Flow:
   *  1. Clinic makes UPI payment to 9149515497@upi
   *  2. Clinic submits the UTR / transaction ID via this endpoint
   *  3. SUPER_ADMIN reviews and verifies via PATCH /admin/subscriptions/payments/:id/verify
   *  4. Subscription is extended 30 days from verification date
   *
   * Only CLINIC_ADMIN and DOCTOR roles may submit payments (not staff roles).
   */
  @Post('payment')
  @HttpCode(HttpStatus.CREATED)
  @Roles(UserRole.CLINIC_ADMIN, UserRole.DOCTOR)
  async submitPayment(
    @CurrentUser() user: JwtPayload,
    @Body() dto: SubmitPaymentDto,
  ) {
    return this.subscriptionService.submitPayment(user.clinicId, dto);
  }

  // ── GET /subscription/payments ─────────────────────────────────────────────

  /**
   * Returns the payment history for the authenticated user's clinic.
   * CLINIC_ADMIN and DOCTOR only — staff should not see billing records.
   */
  @Get('payments')
  @Roles(UserRole.CLINIC_ADMIN, UserRole.DOCTOR)
  async getPaymentHistory(@CurrentUser() user: JwtPayload) {
    return this.subscriptionService.getPaymentHistory(user.clinicId);
  }
}
