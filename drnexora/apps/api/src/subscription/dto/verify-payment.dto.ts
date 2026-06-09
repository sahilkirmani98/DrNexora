// src/subscription/dto/verify-payment.dto.ts
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  MaxLength,
  IsDateString,
} from 'class-validator';

/**
 * VerifyPaymentDto
 *
 * Used by SUPER_ADMIN to confirm a payment record is legitimate.
 * On verification:
 *  1. PaymentRecord.paymentStatus → VERIFIED
 *  2. PaymentRecord.activationDate = now (verifiedAt)
 *  3. PaymentRecord.expiryDate = activationDate + 30 days
 *  4. Subscription.status → ACTIVE
 *  5. Subscription.activationDate = activationDate
 *  6. Subscription.expiryDate = expiryDate
 *  7. Subscription.activatedBy = adminId
 *  8. Clinic.isActive = true
 */
export class VerifyPaymentDto {
  /**
   * Optional admin notes about verification
   * (e.g. "Confirmed via UPI statement — UTR matches").
   */
  @IsString()
  @IsOptional()
  @MaxLength(500)
  notes?: string;

  /**
   * Override activation date. Defaults to now (UTC) if omitted.
   * Useful if admin is backdating an activation.
   */
  @IsDateString()
  @IsOptional()
  activationDate?: string;
}

/**
 * RejectPaymentDto
 *
 * Used by SUPER_ADMIN to reject a payment record.
 * On rejection:
 *  1. PaymentRecord.paymentStatus → FAILED
 *  2. PaymentRecord.rejectionReason = reason
 *  3. Subscription status is NOT changed (still TRIAL/EXPIRED)
 */
export class RejectPaymentDto {
  /**
   * Reason shown to the clinic when they view their payment history.
   * Keep it constructive: e.g. "Transaction ID not found in our UPI statement",
   * "Amount mismatch — please pay ₹999", "Duplicate submission".
   */
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  reason!: string;
}
