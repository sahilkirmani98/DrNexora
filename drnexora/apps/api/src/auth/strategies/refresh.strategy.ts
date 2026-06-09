// src/auth/refresh.strategy.ts
import {
  Injectable,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ConfigService } from '@nestjs/config';
import { ExtractJwt, Strategy } from 'passport-jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../prisma/prisma.service';
import type { JwtPayload } from '../../common/types/jwt-payload.type';
import type { Request } from 'express';

/**
 * Shape of the validated payload attached to `request.user` by this strategy.
 * Includes the raw refresh token so AuthService.refresh() can verify
 * it against the stored hash without a second DB call.
 */
export interface RefreshTokenPayload extends JwtPayload {
  /** Raw refresh token extracted from the request (header or body) */
  rawRefreshToken: string;
}

/**
 * RefreshStrategy — validates refresh tokens.
 *
 * Tokens are accepted from:
 *   1. `X-Refresh-Token` header  (preferred — never logged by proxies)
 *   2. `refreshToken` field in the request body  (fallback)
 *
 * After JWT verification this strategy also:
 *   - Checks `tokenType === 'refresh'` to prevent misuse
 *   - Verifies the raw token against the bcrypt hash stored in the DB
 *   - Checks the user is still active and not soft-deleted
 *
 * This means the refresh endpoint is fully validated before hitting AuthService.
 */
@Injectable()
export class RefreshStrategy extends PassportStrategy(Strategy, 'jwt-refresh') {
  private readonly logger = new Logger(RefreshStrategy.name);

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      // Accept token from header OR body field
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req: Request) => {
          // 1. Prefer X-Refresh-Token header
          const header = req.headers['x-refresh-token'];
          if (typeof header === 'string' && header.length > 0) return header;

          // 2. Fall back to body field
          const body = req.body as Record<string, unknown> | undefined;
          if (body && typeof body['refreshToken'] === 'string') {
            return body['refreshToken'];
          }

          return null;
        },
      ]),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_REFRESH_SECRET'),
      issuer: 'drnexora',
      audience: 'drnexora-api',
      passReqToCallback: true,  // required: we need the raw token from the request
    });
  }

  async validate(
    req: Request,
    payload: JwtPayload,
  ): Promise<RefreshTokenPayload> {
    // 1. Discriminator check — must be a refresh token
    if (payload.tokenType !== 'refresh') {
      throw new UnauthorizedException('Invalid token type for refresh');
    }

    if (!payload.sub) {
      throw new UnauthorizedException('Token is missing subject claim');
    }

    // 2. Extract the raw token from the same extractors used above
    const rawToken =
      (req.headers['x-refresh-token'] as string | undefined) ??
      ((req.body as Record<string, unknown>)?.['refreshToken'] as string | undefined);

    if (!rawToken) {
      throw new UnauthorizedException('Refresh token not found in request');
    }

    // 3. Load user and validate hash
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        isActive: true,
        deletedAt: true,
        refreshTokenHash: true,
        refreshTokenIssuedAt: true,
      },
    });

    if (!user || !user.isActive || user.deletedAt !== null) {
      throw new UnauthorizedException('Session is no longer valid');
    }

    if (!user.refreshTokenHash) {
      throw new UnauthorizedException('No active session found — please log in again');
    }

    const tokenMatches = await bcrypt.compare(rawToken, user.refreshTokenHash);

    if (!tokenMatches) {
      // Token replay or theft — wipe hash to invalidate the session entirely
      this.logger.warn(
        `Refresh token mismatch for user ${payload.sub} — possible replay attack. Invalidating session.`,
      );
      await this.prisma.user.update({
        where: { id: payload.sub },
        data: { refreshTokenHash: null, refreshTokenIssuedAt: null },
      });
      throw new UnauthorizedException('Refresh token is invalid or has been revoked');
    }

    return { ...payload, rawRefreshToken: rawToken };
  }
}
