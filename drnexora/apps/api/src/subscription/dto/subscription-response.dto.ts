// src/subscription/dto/subscription-response.dto.ts
import { Expose, Type } from 'class-transformer';
import type { SubscriptionStatus, PaymentStatus } from '@prisma/client';

// ── Plan constants ────────────────────────────────────────────────────────────

export const PLAN_AMOUNT_INR = 999 as const;
export const PLAN_NAME = 'STANDARD' as const;
export const TRIAL_DAYS = 7 as const;
export const SUBSCRIPTION_DURATION_DAYS = 30 as const;
export const UPI_VPA = '9149515497@upi' as const;
export const UPI_PHONE = '9149515497' as const;

// ── Payment Record DTO ────────────────────────────────────────────────────────

export class PaymentRecordDto {
  @Expose() id!: string;
  @Expose() clinicId!: string;
  @Expose() subscriptionId!: string;
  @Expose() amount!: string;          // Decimal serialised as string
  @Expose() transactionId!: string;
  @Expose() paymentDate!: Date;
  @Expose() upiId!: string | null;
  @Expose() notes!: string | null;
  @Expose() paymentStatus!: PaymentStatus;
  @Expose() activatedBy!: string | null;
  @Expose() verifiedAt!: Date | null;
  @Expose() rejectionReason!: string | null;
  @Expose() activationDate!: Date | null;
  @Expose() expiryDate!: Date | null;
  @Expose() createdAt!: Date;
  @Expose() updatedAt!: Date;
}

// ── Subscription Status DTO ───────────────────────────────────────────────────

export class SubscriptionStatusDto {
  @Expose() id!: string;
  @Expose() clinicId!: string;
  @Expose() status!: SubscriptionStatus;

  @Expose() trialStartDate!: Date;
  @Expose() trialEndDate!: Date;
  @Expose() activationDate!: Date | null;
  @Expose() expiryDate!: Date | null;
  @Expose() activatedBy!: string | null;

  @Expose() planName!: string;
  @Expose() planAmount!: string;        // Decimal serialised as string

  @Expose() createdAt!: Date;
  @Expose() updatedAt!: Date;

  // ── Derived / computed fields ─────────────────────────────────────────────

  /** True when the subscription is currently usable */
  @Expose() isAccessible!: boolean;

  /** Days remaining in trial or paid period. Negative when expired. */
  @Expose() daysRemaining!: number;

  /** Human-readable expiry date (trial or paid) */
  @Expose() effectiveExpiryDate!: Date | null;

  /** Payment instructions for the clinic */
  @Expose() paymentInfo!: PaymentInfoDto;
}

export class PaymentInfoDto {
  @Expose() upiId!: string;
  @Expose() upiPhone!: string;
  @Expose() amount!: number;
  @Expose() currency!: string;
  @Expose() instructions!: string;
}

// ── Admin List DTO ────────────────────────────────────────────────────────────

export class AdminSubscriptionListItemDto {
  @Expose() id!: string;
  @Expose() clinicId!: string;
  @Expose() clinicName!: string;
  @Expose() status!: SubscriptionStatus;
  @Expose() trialEndDate!: Date;
  @Expose() activationDate!: Date | null;
  @Expose() expiryDate!: Date | null;
  @Expose() planAmount!: string;
  @Expose() isAccessible!: boolean;
  @Expose() daysRemaining!: number;
  @Expose() pendingPaymentsCount!: number;
}

export class AdminSubscriptionListDto {
  @Expose() @Type(() => AdminSubscriptionListItemDto)
  items!: AdminSubscriptionListItemDto[];

  @Expose() total!: number;
  @Expose() page!: number;
  @Expose() pageSize!: number;
}
