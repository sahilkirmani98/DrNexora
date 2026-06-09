// src/common/decorators/public.decorator.ts
import { SetMetadata } from '@nestjs/common';

/**
 * IS_PUBLIC_KEY — metadata key read by JwtAuthGuard to skip auth.
 *
 * Exported here AND from jwt-auth.guard.ts for backwards compat.
 * Import from here for new code.
 */
export const IS_PUBLIC_KEY = 'isPublic' as const;

/**
 * @Public()
 *
 * Apply to a controller class or handler method to allow unauthenticated access.
 * JwtAuthGuard reads this metadata and skips Passport authentication.
 *
 * @example
 *   @Public()
 *   @Post('auth/login')
 *   login(@Body() dto: LoginDto) { ... }
 *
 *   @Public()
 *   @Get('health')
 *   health() { ... }
 */
export const Public = (): MethodDecorator & ClassDecorator =>
  SetMetadata(IS_PUBLIC_KEY, true);
