// src/common/types/jwt-payload.type.ts
import type { UserRole } from '@prisma/client';

/**
 * Shape of the data encoded inside every JWT (access & refresh).
 *
 * Kept minimal — only stable, non-sensitive fields.
 * `tokenType` discriminates access tokens from refresh tokens
 * so a refresh token cannot be used as a bearer token.
 */
export interface JwtPayload {
  /** User primary key (cuid) */
  sub: string;

  /** Clinic the user belongs to — empty string for SUPER_ADMIN */
  clinicId: string;

  /** Prisma UserRole enum value */
  role: UserRole;

  /** Indexed email — useful for logging / rate-limit keying */
  email: string;

  /** Discriminator: 'access' | 'refresh' */
  tokenType: TokenType;

  /** Standard JWT issued-at (seconds) */
  iat?: number;

  /** Standard JWT expiry (seconds) */
  exp?: number;
}

export type TokenType = 'access' | 'refresh';

/**
 * Minimal user context attached to every authenticated request.
 * Identical to JwtPayload but re-exported for clarity in controller signatures.
 */
export type AuthenticatedUser = JwtPayload;
