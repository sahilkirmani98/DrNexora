// src/subscription/dto/submit-payment.dto.ts
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsDateString,
  MaxLength,
  MinLength,
  Matches,
} from 'class-validator';

/**
 * SubmitPaymentDto
 *
 * Submitted by clinic staff (CLINIC_ADMIN or DOCTOR) after making a UPI
 * payment to the platform UPI VPA (9149515497@upi).
 * The SUPER_ADMIN will manually verify the transaction and activate
 * the subscription.
 */
export class SubmitPaymentDto {
  /**
   * UPI Transaction Reference (UTR) or transaction ID as shown in the
   * payment app. Format varies by bank: 12-digit numeric for NEFT/IMPS,
   * alphanumeric for UPI (e.g. "T2506051234567890123456").
   */
  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  @MaxLength(64)
  transactionId!: string;

  /**
   * Date and time the payment was made (ISO 8601).
   * Must be provided by the clinic; used for audit trail.
   */
  @IsDateString()
  @IsNotEmpty()
  paymentDate!: string;

  /**
   * UPI ID / VPA the clinic used to send payment (e.g. "john@okicici").
   * Optional but helps admin verify faster.
   */
  @IsString()
  @IsOptional()
  @MaxLength(100)
  @Matches(/^[a-zA-Z0-9._-]+@[a-zA-Z0-9]+$/, {
    message: 'upiId must be a valid UPI VPA (e.g. name@bankname)',
  })
  upiId?: string;

  /**
   * Free-text notes from the clinic (e.g. "Paid via PhonePe", "Month of July").
   */
  @IsString()
  @IsOptional()
  @MaxLength(500)
  notes?: string;
}
