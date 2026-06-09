// src/auth/jwt.strategy.ts
import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ConfigService } from '@nestjs/config';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { JwtPayload } from '../../common/types/jwt-payload.type';

/**
 * JwtStrategy — validates access tokens from the `Authorization: Bearer <token>` header.
 *
 * Critical: rejects tokens where `tokenType !== 'access'` so that a refresh token
 * cannot be used as a bearer token even if it is structurally valid.
 *
 * The validated payload is attached to `request.user` by Passport.
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  private readonly logger = new Logger(JwtStrategy.name);

  constructor(private readonly config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_SECRET'),
      issuer: 'drnexora',
      audience: 'drnexora-api',
    });
  }

  /**
   * Called by Passport after signature & expiry are verified.
   * Return value is placed on `request.user`.
   * Throw to reject the token.
   */
  validate(payload: JwtPayload): JwtPayload {
    if (!payload.sub) {
      throw new UnauthorizedException('Token is missing subject claim');
    }

    if (!payload.role) {
      throw new UnauthorizedException('Token is missing role claim');
    }

    // Reject refresh tokens used as access tokens
    if (payload.tokenType !== 'access') {
      this.logger.warn(
        `Rejected non-access token for user ${payload.sub} (type: ${payload.tokenType ?? 'undefined'})`,
      );
      throw new UnauthorizedException('Invalid token type');
    }

    return payload;
  }
}
