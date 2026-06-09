// src/subscription/dto/activate-subscription.dto.ts
import {
  IsOptional,
  IsString,
  MaxLength,
  IsInt,
  Min,
  Max,
  IsDateString,
  IsEnum,
} from 'class-validator';
import { SubscriptionStatus } from '@prisma/client';

/**
 * AdminActivateSubscriptionDto
 *
 * SUPER_ADMIN manually activates or extends a clinic's subscription
 * without going through the payment verification flow (e.g. for
 * complimentary access, corrections, or initial onboarding).
 */
export class AdminActivateSubscriptionDto {
  /**
   * How many days to grant from today.
   * Defaults to 30 (one standard monthly cycle).
   * Min: 1, Max: 365 (hard cap to prevent typos like "3650").
   */
  @IsInt()
  @Min(1)
  @Max(365)
  @IsOptional()
  durationDays?: number = 30;

  /**
   * Override the start date for the subscription period.
   * Defaults to UTC now if omitted.
   */
  @IsDateString()
  @IsOptional()
  activationDate?: string;

  /**
   * Admin notes for the audit trail (reason for manual activation).
   */
  @IsString()
  @IsOptional()
  @MaxLength(500)
  notes?: string;
}

/**
 * AdminSetSubscriptionStatusDto
 *
 * SUPER_ADMIN directly sets a clinic's subscription status.
 * Intended for suspend/cancel operations; use AdminActivateSubscriptionDto
 * for ACTIVE state — it correctly computes expiryDate.
 */
export class AdminSetSubscriptionStatusDto {
  @IsEnum(SubscriptionStatus)
  status!: SubscriptionStatus;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  reason?: string;
}

/**
 * AdminExtendTrialDto
 *
 * Extends the trial period for a clinic.
 */
export class AdminExtendTrialDto {
  /**
   * Number of additional days to add to the current trialEndDate.
   * Min: 1, Max: 30.
   */
  @IsInt()
  @Min(1)
  @Max(30)
  additionalDays!: number;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  reason?: string;
}
