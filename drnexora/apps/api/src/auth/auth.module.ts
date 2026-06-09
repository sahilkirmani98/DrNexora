// src/auth/auth.module.ts
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';

import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtStrategy } from './strategies/jwt.strategy';
import { RefreshStrategy } from './strategies/refresh.strategy';
import { RolesGuard } from './roles.guard';

/**
 * AuthModule — self-contained authentication system.
 *
 * Provides:
 *   - AuthService          : login, refresh, logout, me
 *   - JwtStrategy          : validates access tokens (passport 'jwt')
 *   - RefreshStrategy      : validates refresh tokens (passport 'jwt-refresh')
 *   - RolesGuard           : RBAC enforcement (exported for use in other modules)
 *   - JwtModule            : exported so other modules can call JwtService.verify()
 *
 * Environment variables consumed:
 *   JWT_SECRET             : HMAC secret for access tokens
 *   JWT_REFRESH_SECRET     : separate HMAC secret for refresh tokens
 *
 * Both secrets MUST be different and cryptographically random (≥ 32 bytes).
 * Generate with: `openssl rand -base64 48`
 *
 * JwtModule is configured async (forRootAsync) so that ConfigService is
 * available — this avoids reading process.env directly in module metadata.
 *
 * PassportModule is registered here only; the actual strategies are
 * instantiated as providers and self-register with Passport by name.
 */
@Module({
  imports: [
    ConfigModule,   // ensures ConfigService is available in this module scope

    PassportModule.register({ defaultStrategy: 'jwt' }),

    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        // Default signing options — individual sign calls can override these
        secret: config.getOrThrow<string>('JWT_SECRET'),
        signOptions: {
          issuer: 'drnexora',
          audience: 'drnexora-api',
          // No default expiresIn here — each signAsync call sets its own TTL
          // to make access vs. refresh TTLs explicit and testable.
        },
        verifyOptions: {
          issuer: 'drnexora',
          audience: 'drnexora-api',
        },
      }),
    }),
  ],

  controllers: [AuthController],

  providers: [
    AuthService,

    // Passport strategies — self-register as 'jwt' and 'jwt-refresh' respectively
    JwtStrategy,
    RefreshStrategy,

    // RBAC guard — also exported so other feature modules can import it directly
    RolesGuard,
  ],

  exports: [
    AuthService,
    RolesGuard,
    JwtModule,   // allows other modules to inject JwtService for token verification
  ],
})
export class AuthModule {}
