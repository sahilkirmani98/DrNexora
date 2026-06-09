// src/auth/dto/auth-response.dto.ts
import { Exclude, Expose, Type } from 'class-transformer';
import type { UserRole } from '@prisma/client';

// ── Nested DTOs ───────────────────────────────────────────────────────────────

@Expose()
export class DoctorProfileResponse {
  @Expose() registrationNumber!: string;
  @Expose() stateMedicalCouncil!: string | null;
  @Expose() qualifications!: string[];
  @Expose() specialization!: string | null;
  @Expose() defaultConsultationFee!: string | null; // Decimal serialised as string
  @Expose() consultationDurationMinutes!: number;
}

@Expose()
export class ClinicSummaryResponse {
  @Expose() id!: string;
  @Expose() name!: string;
  @Expose() slug!: string;
  @Expose() city!: string | null;
  @Expose() timezone!: string;
  @Expose() currency!: string;
  @Expose() plan!: string;
}

// ── Auth user ─────────────────────────────────────────────────────────────────

/**
 * User object returned in login / me responses.
 * Sensitive fields (passwordHash, refreshTokenHash, etc.) are never included.
 */
@Expose()
export class AuthUserResponse {
  @Expose() id!: string;
  @Expose() clinicId!: string | null;
  @Expose() email!: string;
  @Expose() firstName!: string;
  @Expose() lastName!: string;
  @Expose() role!: UserRole;
  @Expose() isEmailVerified!: boolean;
  @Expose() lastLoginAt!: Date | null;
  @Expose() createdAt!: Date;

  @Expose()
  @Type(() => DoctorProfileResponse)
  doctorProfile!: DoctorProfileResponse | null;

  @Expose()
  @Type(() => ClinicSummaryResponse)
  clinic!: ClinicSummaryResponse | null;

  /** Derived convenience field */
  @Expose()
  get fullName(): string {
    return `${this.firstName} ${this.lastName}`;
  }
}

// ── Endpoint response shapes ──────────────────────────────────────────────────

/**
 * POST /auth/login  →  200 OK
 */
export interface LoginResponse {
  readonly accessToken: string;
  readonly refreshToken: string;
  /** Seconds until the access token expires */
  readonly expiresIn: number;
  readonly tokenType: 'Bearer';
  readonly user: AuthUserResponse;
}

/**
 * POST /auth/refresh  →  200 OK
 */
export interface RefreshResponse {
  readonly accessToken: string;
  readonly expiresIn: number;
  readonly tokenType: 'Bearer';
}

/**
 * POST /auth/logout  →  204 No Content
 * No body — void return.
 */

/**
 * GET /auth/me  →  200 OK
 */
export type MeResponse = AuthUserResponse;
