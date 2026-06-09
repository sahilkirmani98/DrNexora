// src/auth/auth.service.ts
import {
  Injectable,
  UnauthorizedException,
  ForbiddenException,
  Logger,
  InternalServerErrorException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import type { LoginDto } from './dto/login.dto';
import {
  AuthUserResponse,
  ClinicSummaryResponse,
  DoctorProfileResponse,
  type LoginResponse,
  type RefreshResponse,
  type MeResponse,
} from './dto/auth-response.dto';
import type { JwtPayload } from '../common/types/jwt-payload.type';
import { plainToInstance } from 'class-transformer';

// ── Token TTLs ────────────────────────────────────────────────────────────────

const ACCESS_TTL_SECONDS  = 60 * 60 * 8;           //  8 hours
const REFRESH_TTL_SECONDS = 60 * 60 * 24 * 30;     // 30 days
const REFRESH_TTL_EXTENDED = 60 * 60 * 24 * 90;    // 90 days (rememberMe)

// ── Lockout policy ────────────────────────────────────────────────────────────

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1_000; // 15 minutes

// ── bcrypt cost ───────────────────────────────────────────────────────────────

const BCRYPT_ROUNDS = 12;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  // ── Login ──────────────────────────────────────────────────────────────────

  async login(dto: LoginDto): Promise<LoginResponse> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      include: {
        doctorProfile: true,
        clinic: {
          select: {
            id: true,
            name: true,
            slug: true,
            city: true,
            timezone: true,
            currency: true,
            plan: true,
          },
        },
      },
    });

    // Always run bcrypt to prevent user-enumeration via timing
    const dummyHash = '$2a$12$dummyhashfordummyusertopreventtimingattacks000000000';
    const candidateHash = user?.passwordHash ?? dummyHash;

    const passwordValid = await bcrypt.compare(dto.password, candidateHash);

    // ── Account checks (run AFTER constant-time compare) ────────────────────
    if (!user || !user.isActive || user.deletedAt !== null) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // ── Lockout check ────────────────────────────────────────────────────────
    if (user.lockedUntil !== null && user.lockedUntil > new Date()) {
      const retryAfterSecs = Math.ceil(
        (user.lockedUntil.getTime() - Date.now()) / 1000,
      );
      throw new ForbiddenException(
        `Account temporarily locked. Retry in ${retryAfterSecs} seconds.`,
      );
    }

    if (!passwordValid) {
      const newAttempts = user.failedLoginAttempts + 1;
      const shouldLock = newAttempts >= MAX_FAILED_ATTEMPTS;

      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: newAttempts,
          lockedUntil: shouldLock
            ? new Date(Date.now() + LOCKOUT_DURATION_MS)
            : null,
        },
      });

      if (shouldLock) {
        this.logger.warn(`Account locked after ${newAttempts} failed attempts: ${user.email}`);
      }

      throw new UnauthorizedException('Invalid credentials');
    }

    // ── Issue tokens ─────────────────────────────────────────────────────────
    const payload: Omit<JwtPayload, 'iat' | 'exp' | 'tokenType'> = {
      sub: user.id,
      clinicId: user.clinicId ?? '',
      role: user.role,
      email: user.email,
    };

    const refreshTtl = dto.rememberMe ? REFRESH_TTL_EXTENDED : REFRESH_TTL_SECONDS;

    const [accessToken, refreshToken] = await Promise.all([
      this.signAccess(payload),
      this.signRefresh(payload, refreshTtl),
    ]);

    const refreshHash = await bcrypt.hash(refreshToken, BCRYPT_ROUNDS);

    // ── Persist session + reset lockout ──────────────────────────────────────
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        lastLoginAt: new Date(),
        failedLoginAttempts: 0,
        lockedUntil: null,
        refreshTokenHash: refreshHash,
        refreshTokenIssuedAt: new Date(),
      },
    });

    this.logger.log(`Login: ${user.email} (${user.role}) — clinic: ${user.clinicId ?? 'none'}`);

    return {
      accessToken,
      refreshToken,
      expiresIn: ACCESS_TTL_SECONDS,
      tokenType: 'Bearer',
      user: this.toUserResponse(user),
    };
  }

  // ── Refresh ────────────────────────────────────────────────────────────────

  /**
   * Issues a new access token.
   * The refresh token itself is NOT rotated here — rotation happens only
   * on explicit re-login (avoids session expiry on concurrent tabs).
   *
   * Token hash verification is performed in RefreshStrategy.validate()
   * before this method is called.
   */
  async refresh(payload: JwtPayload): Promise<RefreshResponse> {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: { isActive: true, deletedAt: true, role: true, clinicId: true, email: true },
    });

    if (!user || !user.isActive || user.deletedAt !== null) {
      throw new UnauthorizedException('Session is no longer valid');
    }

    // Re-read role/clinicId from DB in case they changed since the token was issued
    const freshPayload: Omit<JwtPayload, 'iat' | 'exp' | 'tokenType'> = {
      sub: payload.sub,
      clinicId: user.clinicId ?? '',
      role: user.role,
      email: user.email,
    };

    const accessToken = await this.signAccess(freshPayload);

    return { accessToken, expiresIn: ACCESS_TTL_SECONDS, tokenType: 'Bearer' };
  }

  // ── Logout ─────────────────────────────────────────────────────────────────

  async logout(userId: string): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshTokenHash: null, refreshTokenIssuedAt: null },
    });
    this.logger.log(`Logout: user ${userId}`);
  }

  // ── Me ─────────────────────────────────────────────────────────────────────

  async me(userId: string): Promise<MeResponse> {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: {
        doctorProfile: true,
        clinic: {
          select: {
            id: true,
            name: true,
            slug: true,
            city: true,
            timezone: true,
            currency: true,
            plan: true,
          },
        },
      },
    });

    return this.toUserResponse(user);
  }

  // ── Private helpers ────────────────────────────────────────────────────────

  private async signAccess(
    payload: Omit<JwtPayload, 'iat' | 'exp' | 'tokenType'>,
  ): Promise<string> {
    return this.jwt.signAsync(
      { ...payload, tokenType: 'access' } satisfies Omit<JwtPayload, 'iat' | 'exp'>,
      {
        secret: this.config.getOrThrow<string>('JWT_SECRET'),
        expiresIn: ACCESS_TTL_SECONDS,
        issuer: 'drnexora',
        audience: 'drnexora-api',
      },
    );
  }

  private async signRefresh(
    payload: Omit<JwtPayload, 'iat' | 'exp' | 'tokenType'>,
    ttl: number,
  ): Promise<string> {
    return this.jwt.signAsync(
      { ...payload, tokenType: 'refresh' } satisfies Omit<JwtPayload, 'iat' | 'exp'>,
      {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
        expiresIn: ttl,
        issuer: 'drnexora',
        audience: 'drnexora-api',
      },
    );
  }

  /**
   * Maps a Prisma User + relations to the AuthUserResponse DTO.
   * Uses class-transformer so @Exclude / @Expose rules are honoured.
   */
  private toUserResponse(user: {
    id: string;
    clinicId: string | null;
    email: string;
    firstName: string;
    lastName: string;
    role: UserRole;
    isEmailVerified: boolean;
    lastLoginAt: Date | null;
    createdAt: Date;
    doctorProfile: {
      registrationNumber: string;
      stateMedicalCouncil: string | null;
      qualifications: string[];
      specialization: string | null;
      defaultConsultationFee?: unknown;
      consultationDurationMinutes: number;
    } | null;
    clinic: {
      id: string;
      name: string;
      slug: string;
      city: string | null;
      timezone: string;
      currency: string;
      plan: string;
    } | null;
  }): AuthUserResponse {
    return plainToInstance(
      AuthUserResponse,
      {
        id: user.id,
        clinicId: user.clinicId,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
        lastLoginAt: user.lastLoginAt,
        createdAt: user.createdAt,
        doctorProfile: user.doctorProfile
          ? plainToInstance(DoctorProfileResponse, {
              registrationNumber: user.doctorProfile.registrationNumber,
              stateMedicalCouncil: user.doctorProfile.stateMedicalCouncil,
              qualifications: user.doctorProfile.qualifications,
              specialization: user.doctorProfile.specialization,
              defaultConsultationFee: user.doctorProfile.defaultConsultationFee
                ? String(user.doctorProfile.defaultConsultationFee)
                : null,
              consultationDurationMinutes: user.doctorProfile.consultationDurationMinutes,
            })
          : null,
        clinic: user.clinic
          ? plainToInstance(ClinicSummaryResponse, user.clinic)
          : null,
      },
      { excludeExtraneousValues: true },
    );
  }
}
