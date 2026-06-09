// src/subscription/subscription.service.ts
import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  Logger,
  ForbiddenException,
} from '@nestjs/common';
import { SubscriptionStatus, PaymentStatus } from '@prisma/client';
import type { Subscription, PaymentRecord } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { SubmitPaymentDto } from './dto/submit-payment.dto';
import type { VerifyPaymentDto, RejectPaymentDto } from './dto/verify-payment.dto';
import type {
  AdminActivateSubscriptionDto,
  AdminSetSubscriptionStatusDto,
  AdminExtendTrialDto,
} from './dto/activate-subscription.dto';
import {
  PLAN_AMOUNT_INR,
  PLAN_NAME,
  TRIAL_DAYS,
  SUBSCRIPTION_DURATION_DAYS,
  UPI_VPA,
  UPI_PHONE,
  type SubscriptionStatusDto,
  type PaymentInfoDto,
  type AdminSubscriptionListItemDto,
} from './dto/subscription-response.dto';

// ── Constants ─────────────────────────────────────────────────────────────────

const MS_PER_DAY = 24 * 60 * 60 * 1_000;

// ── Helpers ───────────────────────────────────────────────────────────────────

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * MS_PER_DAY);
}

function daysUntil(target: Date): number {
  return Math.ceil((target.getTime() - Date.now()) / MS_PER_DAY);
}

function isSubscriptionAccessible(sub: {
  status: SubscriptionStatus;
  trialEndDate: Date;
  expiryDate: Date | null;
}): boolean {
  const now = new Date();
  if (sub.status === SubscriptionStatus.TRIAL) return now <= sub.trialEndDate;
  if (sub.status === SubscriptionStatus.ACTIVE && sub.expiryDate) return now <= sub.expiryDate;
  return false;
}

function effectiveExpiryDate(sub: {
  status: SubscriptionStatus;
  trialEndDate: Date;
  expiryDate: Date | null;
}): Date | null {
  if (sub.status === SubscriptionStatus.TRIAL) return sub.trialEndDate;
  return sub.expiryDate ?? null;
}

function daysRemainingForSub(sub: {
  status: SubscriptionStatus;
  trialEndDate: Date;
  expiryDate: Date | null;
}): number {
  const expiry = effectiveExpiryDate(sub);
  return expiry ? daysUntil(expiry) : -999;
}

function buildPaymentInfo(): PaymentInfoDto {
  return {
    upiId: UPI_VPA,
    upiPhone: UPI_PHONE,
    amount: PLAN_AMOUNT_INR,
    currency: 'INR',
    instructions:
      `Pay ₹${PLAN_AMOUNT_INR} to UPI ID ${UPI_VPA} (Phone: ${UPI_PHONE}) ` +
      `then submit your UPI Transaction ID / UTR number via the payment submission form.`,
  };
}

// ── Service ───────────────────────────────────────────────────────────────────

@Injectable()
export class SubscriptionService {
  private readonly logger = new Logger(SubscriptionService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ── Init trial (called on clinic creation) ─────────────────────────────────

  /**
   * Creates the initial Subscription record for a newly onboarded clinic.
   * Must be called inside the same transaction as clinic creation when possible.
   * The 7-day trial window begins at `now`.
   *
   * @throws ConflictException if a subscription already exists for the clinic.
   */
  async initTrial(clinicId: string): Promise<Subscription> {
    const existing = await this.prisma.subscription.findUnique({
      where: { clinicId },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException(`Subscription already exists for clinic ${clinicId}`);
    }

    const now = new Date();
    const trialEndDate = addDays(now, TRIAL_DAYS);

    const subscription = await this.prisma.subscription.create({
      data: {
        clinicId,
        status: SubscriptionStatus.TRIAL,
        trialStartDate: now,
        trialEndDate,
        planName: PLAN_NAME,
        planAmount: PLAN_AMOUNT_INR,
      },
    });

    this.logger.log(
      `Trial initialised for clinicId=${clinicId}; expires=${trialEndDate.toISOString()}`,
    );

    return subscription;
  }

  // ── Subscription status (clinic view) ──────────────────────────────────────

  /**
   * Returns the full subscription status for a clinic, enriched with derived
   * fields like daysRemaining, isAccessible, and payment instructions.
   */
  async getStatus(clinicId: string): Promise<SubscriptionStatusDto> {
    const sub = await this.findSubscriptionOrThrow(clinicId);
    return this.toStatusDto(sub);
  }

  // ── Payment submission (clinic → pending) ──────────────────────────────────

  /**
   * Clinic staff submits a UPI transaction ID after paying.
   * Creates a PaymentRecord with PENDING status for admin review.
   *
   * Rules:
   *  - Clinic must have a subscription (trial or otherwise).
   *  - Duplicate transactionId within the same clinic is rejected.
   *  - A pending payment from the same clinic within the last 24 h is rejected
   *    to prevent spam submissions (admin can override via reject + resubmit).
   */
  async submitPayment(
    clinicId: string,
    dto: SubmitPaymentDto,
  ): Promise<PaymentRecord> {
    const sub = await this.findSubscriptionOrThrow(clinicId);

    // Prevent duplicate transactionId for the same clinic
    const duplicate = await this.prisma.paymentRecord.findFirst({
      where: { clinicId, transactionId: dto.transactionId },
      select: { id: true, paymentStatus: true },
    });
    if (duplicate) {
      throw new ConflictException(
        `Transaction ID "${dto.transactionId}" has already been submitted ` +
        `(status: ${duplicate.paymentStatus}).`,
      );
    }

    // Throttle: allow only one PENDING submission per clinic at a time
    const existingPending = await this.prisma.paymentRecord.findFirst({
      where: { clinicId, paymentStatus: PaymentStatus.PENDING },
      select: { id: true, createdAt: true },
    });
    if (existingPending) {
      throw new ConflictException(
        `You already have a pending payment (submitted ${existingPending.createdAt.toLocaleDateString('en-IN')}). ` +
        `Please wait for admin verification before submitting another.`,
      );
    }

    const paymentDate = new Date(dto.paymentDate);
    if (isNaN(paymentDate.getTime())) {
      throw new BadRequestException('Invalid paymentDate format');
    }

    const record = await this.prisma.paymentRecord.create({
      data: {
        clinicId,
        subscriptionId: sub.id,
        amount: PLAN_AMOUNT_INR,
        transactionId: dto.transactionId,
        paymentDate,
        upiId: dto.upiId ?? null,
        notes: dto.notes ?? null,
        paymentStatus: PaymentStatus.PENDING,
      },
    });

    this.logger.log(
      `Payment submitted: clinicId=${clinicId}, txId=${dto.transactionId}, recordId=${record.id}`,
    );

    return record;
  }

  /**
   * Returns the payment history for a clinic (latest first).
   */
  async getPaymentHistory(clinicId: string): Promise<PaymentRecord[]> {
    return this.prisma.paymentRecord.findMany({
      where: { clinicId },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ── Admin: verify payment ──────────────────────────────────────────────────

  /**
   * SUPER_ADMIN verifies a pending payment.
   *
   * Atomically:
   *  1. Marks PaymentRecord as VERIFIED with activationDate and expiryDate.
   *  2. Sets Subscription to ACTIVE; extends expiryDate by 30 days from activationDate.
   *  3. Ensures Clinic.isActive = true.
   */
  async verifyPayment(
    paymentId: string,
    adminId: string,
    dto: VerifyPaymentDto,
  ): Promise<PaymentRecord> {
    const record = await this.findPaymentRecordOrThrow(paymentId);

    if (record.paymentStatus !== PaymentStatus.PENDING) {
      throw new BadRequestException(
        `Payment ${paymentId} is already ${record.paymentStatus}. Only PENDING payments can be verified.`,
      );
    }

    const activationDate = dto.activationDate
      ? new Date(dto.activationDate)
      : new Date();

    if (isNaN(activationDate.getTime())) {
      throw new BadRequestException('Invalid activationDate format');
    }

    const expiryDate = addDays(activationDate, SUBSCRIPTION_DURATION_DAYS);
    const verifiedAt = new Date();

    const [updatedRecord] = await this.prisma.$transaction([
      // 1. Update payment record
      this.prisma.paymentRecord.update({
        where: { id: paymentId },
        data: {
          paymentStatus: PaymentStatus.VERIFIED,
          activatedBy: adminId,
          verifiedAt,
          activationDate,
          expiryDate,
          notes: dto.notes
            ? `${record.notes ? record.notes + '\n' : ''}[Admin]: ${dto.notes}`
            : record.notes,
        },
      }),

      // 2. Activate / extend subscription
      this.prisma.subscription.update({
        where: { id: record.subscriptionId },
        data: {
          status: SubscriptionStatus.ACTIVE,
          activationDate,
          expiryDate,
          activatedBy: adminId,
        },
      }),

      // 3. Ensure clinic is marked active
      this.prisma.clinic.update({
        where: { id: record.clinicId },
        data: { isActive: true },
      }),
    ]);

    this.logger.log(
      `Payment verified: recordId=${paymentId}, clinicId=${record.clinicId}, ` +
      `activatedBy=${adminId}, expiryDate=${expiryDate.toISOString()}`,
    );

    return updatedRecord;
  }

  // ── Admin: reject payment ─────────────────────────────────────────────────

  /**
   * SUPER_ADMIN rejects a pending payment.
   * Subscription status is NOT changed.
   */
  async rejectPayment(
    paymentId: string,
    adminId: string,
    dto: RejectPaymentDto,
  ): Promise<PaymentRecord> {
    const record = await this.findPaymentRecordOrThrow(paymentId);

    if (record.paymentStatus !== PaymentStatus.PENDING) {
      throw new BadRequestException(
        `Payment ${paymentId} is already ${record.paymentStatus}. Only PENDING payments can be rejected.`,
      );
    }

    const updated = await this.prisma.paymentRecord.update({
      where: { id: paymentId },
      data: {
        paymentStatus: PaymentStatus.FAILED,
        activatedBy: adminId,
        verifiedAt: new Date(),
        rejectionReason: dto.reason,
      },
    });

    this.logger.log(
      `Payment rejected: recordId=${paymentId}, clinicId=${record.clinicId}, ` +
      `adminId=${adminId}, reason="${dto.reason}"`,
    );

    return updated;
  }

  // ── Admin: manual activate subscription ───────────────────────────────────

  /**
   * SUPER_ADMIN manually activates or extends a clinic subscription without
   * going through the payment flow. Useful for complimentary access,
   * corrections, or pre-verified offline payments.
   */
  async adminActivate(
    clinicId: string,
    adminId: string,
    dto: AdminActivateSubscriptionDto,
  ): Promise<Subscription> {
    const sub = await this.findSubscriptionOrThrow(clinicId);

    const durationDays = dto.durationDays ?? SUBSCRIPTION_DURATION_DAYS;
    const activationDate = dto.activationDate
      ? new Date(dto.activationDate)
      : new Date();

    if (isNaN(activationDate.getTime())) {
      throw new BadRequestException('Invalid activationDate format');
    }

    const expiryDate = addDays(activationDate, durationDays);

    const [updatedSub] = await this.prisma.$transaction([
      this.prisma.subscription.update({
        where: { id: sub.id },
        data: {
          status: SubscriptionStatus.ACTIVE,
          activationDate,
          expiryDate,
          activatedBy: adminId,
        },
      }),
      this.prisma.clinic.update({
        where: { id: clinicId },
        data: { isActive: true },
      }),
    ]);

    this.logger.log(
      `Manual activation: clinicId=${clinicId}, adminId=${adminId}, ` +
      `durationDays=${durationDays}, expiryDate=${expiryDate.toISOString()}` +
      (dto.notes ? `, notes="${dto.notes}"` : ''),
    );

    return updatedSub;
  }

  // ── Admin: set subscription status ────────────────────────────────────────

  /**
   * SUPER_ADMIN directly sets the subscription status (suspend, cancel, etc.).
   * For ACTIVE transitions, prefer adminActivate() to get correct expiryDate.
   */
  async adminSetStatus(
    clinicId: string,
    adminId: string,
    dto: AdminSetSubscriptionStatusDto,
  ): Promise<Subscription> {
    if (dto.status === SubscriptionStatus.ACTIVE) {
      throw new BadRequestException(
        'Use PATCH /admin/subscriptions/:clinicId/activate to set ACTIVE status — ' +
        'it correctly computes activation and expiry dates.',
      );
    }

    const sub = await this.findSubscriptionOrThrow(clinicId);
    const isDeactivating =
      dto.status === SubscriptionStatus.SUSPENDED ||
      dto.status === SubscriptionStatus.CANCELLED ||
      dto.status === SubscriptionStatus.EXPIRED;

    const [updatedSub] = await this.prisma.$transaction([
      this.prisma.subscription.update({
        where: { id: sub.id },
        data: {
          status: dto.status,
          activatedBy: adminId,
        },
      }),
      // Deactivate the clinic if suspending/cancelling/expiring
      this.prisma.clinic.update({
        where: { id: clinicId },
        data: { isActive: !isDeactivating },
      }),
    ]);

    this.logger.log(
      `Status changed: clinicId=${clinicId}, status=${dto.status}, ` +
      `adminId=${adminId}` + (dto.reason ? `, reason="${dto.reason}"` : ''),
    );

    return updatedSub;
  }

  // ── Admin: extend trial ────────────────────────────────────────────────────

  /**
   * Extends the trial period for a clinic that is still in TRIAL status.
   */
  async adminExtendTrial(
    clinicId: string,
    adminId: string,
    dto: AdminExtendTrialDto,
  ): Promise<Subscription> {
    const sub = await this.findSubscriptionOrThrow(clinicId);

    if (sub.status !== SubscriptionStatus.TRIAL) {
      throw new BadRequestException(
        `Cannot extend trial: subscription is ${sub.status}, not TRIAL.`,
      );
    }

    const newTrialEndDate = addDays(sub.trialEndDate, dto.additionalDays);

    const updated = await this.prisma.subscription.update({
      where: { id: sub.id },
      data: {
        trialEndDate: newTrialEndDate,
        activatedBy: adminId,   // track who extended the trial
      },
    });

    this.logger.log(
      `Trial extended: clinicId=${clinicId}, adminId=${adminId}, ` +
      `additionalDays=${dto.additionalDays}, newTrialEndDate=${newTrialEndDate.toISOString()}` +
      (dto.reason ? `, reason="${dto.reason}"` : ''),
    );

    return updated;
  }

  // ── Admin: list subscriptions ─────────────────────────────────────────────

  /**
   * Lists all clinic subscriptions with pagination. Used by SUPER_ADMIN
   * dashboard. Includes counts of pending payments per clinic.
   */
  async adminListSubscriptions(
    page: number = 1,
    pageSize: number = 25,
    statusFilter?: SubscriptionStatus,
  ): Promise<{ items: AdminSubscriptionListItemDto[]; total: number }> {
    const skip = (page - 1) * pageSize;

    const where = statusFilter ? { status: statusFilter } : {};

    const [subs, total] = await Promise.all([
      this.prisma.subscription.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        include: {
          clinic: { select: { name: true } },
          paymentRecords: {
            where: { paymentStatus: PaymentStatus.PENDING },
            select: { id: true },
          },
        },
      }),
      this.prisma.subscription.count({ where }),
    ]);

    const items: AdminSubscriptionListItemDto[] = subs.map((sub) => ({
      id: sub.id,
      clinicId: sub.clinicId,
      clinicName: sub.clinic.name,
      status: sub.status,
      trialEndDate: sub.trialEndDate,
      activationDate: sub.activationDate,
      expiryDate: sub.expiryDate,
      planAmount: sub.planAmount.toString(),
      isAccessible: isSubscriptionAccessible(sub),
      daysRemaining: daysRemainingForSub(sub),
      pendingPaymentsCount: sub.paymentRecords.length,
    }));

    return { items, total };
  }

  /**
   * Returns a single clinic's subscription with all payment records.
   * Used by SUPER_ADMIN detail view.
   */
  async adminGetClinicSubscription(clinicId: string): Promise<{
    subscription: SubscriptionStatusDto;
    paymentRecords: PaymentRecord[];
  }> {
    const sub = await this.prisma.subscription.findUnique({
      where: { clinicId },
    });

    if (!sub) {
      throw new NotFoundException(`No subscription found for clinicId=${clinicId}`);
    }

    const paymentRecords = await this.prisma.paymentRecord.findMany({
      where: { clinicId },
      orderBy: { createdAt: 'desc' },
    });

    return { subscription: this.toStatusDto(sub), paymentRecords };
  }

  /**
   * Lists all payment records across all clinics, optionally filtered by status.
   */
  async adminListPayments(
    page: number = 1,
    pageSize: number = 25,
    statusFilter?: PaymentStatus,
  ): Promise<{ items: PaymentRecord[]; total: number }> {
    const skip = (page - 1) * pageSize;
    const where = statusFilter ? { paymentStatus: statusFilter } : {};

    const [items, total] = await Promise.all([
      this.prisma.paymentRecord.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        include: {
          clinic: { select: { name: true, slug: true } },
        },
      }),
      this.prisma.paymentRecord.count({ where }),
    ]);

    return { items, total };
  }

  // ── Expiry sweep (cron / scheduled task) ──────────────────────────────────

  /**
   * Marks all subscriptions whose effective date has passed as EXPIRED and
   * deactivates the corresponding clinics.
   *
   * Call this from a scheduled job (e.g. daily at midnight IST via @nestjs/schedule).
   *
   * @returns Number of subscriptions transitioned to EXPIRED.
   */
  async runExpirySweep(): Promise<{ expiredCount: number }> {
    const now = new Date();

    // Find TRIAL subscriptions past their trial end
    const expiredTrials = await this.prisma.subscription.findMany({
      where: {
        status: SubscriptionStatus.TRIAL,
        trialEndDate: { lt: now },
      },
      select: { id: true, clinicId: true },
    });

    // Find ACTIVE subscriptions past their expiry date
    const expiredActives = await this.prisma.subscription.findMany({
      where: {
        status: SubscriptionStatus.ACTIVE,
        expiryDate: { lt: now },
      },
      select: { id: true, clinicId: true },
    });

    const allExpired = [...expiredTrials, ...expiredActives];
    if (allExpired.length === 0) return { expiredCount: 0 };

    const expiredIds = allExpired.map((s) => s.id);
    const clinicIds = allExpired.map((s) => s.clinicId);

    await this.prisma.$transaction([
      this.prisma.subscription.updateMany({
        where: { id: { in: expiredIds } },
        data: { status: SubscriptionStatus.EXPIRED },
      }),
      this.prisma.clinic.updateMany({
        where: { id: { in: clinicIds } },
        data: { isActive: false },
      }),
    ]);

    this.logger.log(
      `Expiry sweep: ${allExpired.length} subscriptions expired ` +
      `(${expiredTrials.length} trials, ${expiredActives.length} paid). ` +
      `Affected clinics: ${clinicIds.join(', ')}`,
    );

    return { expiredCount: allExpired.length };
  }

  /**
   * Fast check — used internally by SubscriptionActiveGuard.
   * Does NOT throw; returns a boolean. The guard handles the 402.
   */
  async isAccessible(clinicId: string): Promise<boolean> {
    const sub = await this.prisma.subscription.findUnique({
      where: { clinicId },
      select: { status: true, trialEndDate: true, expiryDate: true },
    });
    if (!sub) return false;
    return isSubscriptionAccessible(sub);
  }

  // ── Private helpers ────────────────────────────────────────────────────────

  private async findSubscriptionOrThrow(clinicId: string): Promise<Subscription> {
    const sub = await this.prisma.subscription.findUnique({
      where: { clinicId },
    });
    if (!sub) {
      throw new NotFoundException(
        `No subscription found for clinicId=${clinicId}. ` +
        `Ensure the clinic was created via the standard onboarding flow.`,
      );
    }
    return sub;
  }

  private async findPaymentRecordOrThrow(paymentId: string): Promise<PaymentRecord> {
    const record = await this.prisma.paymentRecord.findUnique({
      where: { id: paymentId },
    });
    if (!record) {
      throw new NotFoundException(`Payment record ${paymentId} not found`);
    }
    return record;
  }

  private toStatusDto(sub: Subscription): SubscriptionStatusDto {
    const expiry = effectiveExpiryDate(sub);
    return {
      id: sub.id,
      clinicId: sub.clinicId,
      status: sub.status,
      trialStartDate: sub.trialStartDate,
      trialEndDate: sub.trialEndDate,
      activationDate: sub.activationDate,
      expiryDate: sub.expiryDate,
      activatedBy: sub.activatedBy,
      planName: sub.planName,
      planAmount: sub.planAmount.toString(),
      createdAt: sub.createdAt,
      updatedAt: sub.updatedAt,
      isAccessible: isSubscriptionAccessible(sub),
      daysRemaining: daysRemainingForSub(sub),
      effectiveExpiryDate: expiry,
      paymentInfo: buildPaymentInfo(),
    };
  }
}
