// src/auth/dto/refresh-token.dto.ts
import { IsString, IsNotEmpty, IsUUID, IsOptional } from 'class-validator';

/**
 * POST /api/v1/auth/refresh
 *
 * The refresh token is accepted via two mechanisms (both supported):
 *   1. `X-Refresh-Token` header  ← preferred (token never touches logs)
 *   2. Body field `refreshToken`  ← fallback for clients that can't set headers
 *
 * `userId` is required to look up the stored hash without decoding the
 * JWT on every call (avoids issuing a new secret just for refresh decoding).
 */
export class RefreshTokenDto {
  @IsString()
  @IsNotEmpty({ message: 'userId is required' })
  userId!: string;

  /**
   * Raw refresh token — required if NOT sent via X-Refresh-Token header.
   */
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  refreshToken?: string;
}

/**
 * POST /api/v1/auth/logout
 *
 * Explicit logout invalidates the stored refresh-token hash.
 * Requires a valid access token (JwtAuthGuard) — userId is extracted
 * from the bearer token, not the body.
 */
export class LogoutDto {
  /**
   * Optionally pass the refresh token to allow server-side token family
   * invalidation in future (currently reserved).
   */
  @IsOptional()
  @IsString()
  refreshToken?: string;
}
