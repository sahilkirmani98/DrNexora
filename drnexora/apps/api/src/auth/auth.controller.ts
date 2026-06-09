// src/auth/auth.controller.ts
import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
  Version,
  Headers,
  Req,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request } from 'express';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto, LogoutDto } from './dto/refresh-token.dto';
import type {
  LoginResponse,
  RefreshResponse,
  MeResponse,
} from './dto/auth-response.dto';
import { JwtAuthGuard, Public } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { JwtPayload } from '../common/types/jwt-payload.type';
import type { RefreshTokenPayload } from './strategies/refresh.strategy';
import { Roles, RolesGuard } from './roles.guard';
import { UserRole } from '@prisma/client';

/**
 * AuthController — all routes live under `/api/v1/auth`
 *
 * Route map:
 *   POST  /auth/login      — exchange credentials for tokens        (public)
 *   POST  /auth/refresh    — issue new access token                  (refresh-token guard)
 *   POST  /auth/logout     — invalidate refresh token               (access-token guard)
 *   GET   /auth/me         — return the currently authenticated user (access-token guard)
 *
 * Throttling: login and refresh are protected by an additional tight
 * ThrottlerGuard to limit brute-force beyond the DB-level lockout.
 */
@Controller({ path: 'auth', version: '1' })
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // ── POST /auth/login ───────────────────────────────────────────────────────

  /**
   * Authenticate with email + password.
   * Returns access token, refresh token, and the authenticated user.
   */
  @Public()
  @UseGuards(ThrottlerGuard)
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: LoginDto): Promise<LoginResponse> {
    return this.authService.login(dto);
  }

  // ── POST /auth/refresh ─────────────────────────────────────────────────────

  /**
   * Issue a new access token using a valid refresh token.
   *
   * Accepts the refresh token via:
   *   - `X-Refresh-Token` header  (preferred)
   *   - `refreshToken` field in the JSON body  (fallback)
   *
   * The `userId` body field is required for the DB lookup.
   */
  @Public()                                     // bypass JwtAuthGuard
  @UseGuards(ThrottlerGuard, AuthGuard('jwt-refresh'))  // use RefreshStrategy
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @CurrentUser() user: RefreshTokenPayload,
  ): Promise<RefreshResponse> {
    return this.authService.refresh(user);
  }

  // ── POST /auth/logout ──────────────────────────────────────────────────────

  /**
   * Invalidate the current session by wiping the stored refresh-token hash.
   * Requires a valid access token.
   */
  @UseGuards(JwtAuthGuard)
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @CurrentUser() user: JwtPayload,
    @Body() _dto: LogoutDto,        // reserved for future token-family invalidation
  ): Promise<void> {
    return this.authService.logout(user.sub);
  }

  // ── GET /auth/me ───────────────────────────────────────────────────────────

  /**
   * Return the full profile of the currently authenticated user.
   * Includes clinic summary and doctor profile when applicable.
   */
  @UseGuards(JwtAuthGuard)
  @Get('me')
  async me(@CurrentUser() user: JwtPayload): Promise<MeResponse> {
    return this.authService.me(user.sub);
  }

  // ── GET /auth/me/roles — dev/admin utility ─────────────────────────────────

  /**
   * Return the authenticated user's role and clinic context.
   * Useful for frontend permission bootstrapping.
   * Restricted to active clinic members (not SUPER_ADMIN only).
   */
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(
    UserRole.SUPER_ADMIN,
    UserRole.CLINIC_ADMIN,
    UserRole.DOCTOR,
    UserRole.RECEPTIONIST,
  )
  @Get('me/roles')
  getRoleContext(@CurrentUser() user: JwtPayload): {
    role: string;
    clinicId: string;
    permissions: string[];
  } {
    return {
      role: user.role,
      clinicId: user.clinicId,
      permissions: resolvePermissions(user.role as UserRole),
    };
  }
}

// ── Permission resolver ───────────────────────────────────────────────────────

/**
 * Coarse-grained permission strings derived from role.
 * Fine-grained object-level permissions are handled per-service.
 */
function resolvePermissions(role: UserRole): string[] {
  const base: Record<UserRole, string[]> = {
    [UserRole.SUPER_ADMIN]: [
      'clinic:manage',
      'user:manage',
      'prescription:manage',
      'consultation:manage',
      'medicine:manage',
      'report:view',
    ],
    [UserRole.CLINIC_ADMIN]: [
      'user:manage',
      'prescription:manage',
      'consultation:manage',
      'medicine:manage',
      'report:view',
    ],
    [UserRole.DOCTOR]: [
      'prescription:write',
      'prescription:read',
      'consultation:write',
      'consultation:read',
      'patient:read',
      'medicine:read',
    ],
    [UserRole.NURSE]: [
      'prescription:read',
      'consultation:read',
      'patient:read',
    ],
    [UserRole.RECEPTIONIST]: [
      'patient:write',
      'patient:read',
      'appointment:write',
      'appointment:read',
    ],
    [UserRole.PHARMACIST]: [
      'prescription:read',
      'medicine:manage',
    ],
    [UserRole.LAB_TECHNICIAN]: [
      'consultation:read',
      'patient:read',
    ],
  };

  return base[role] ?? [];
}
