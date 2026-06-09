// src/common/guards/jwt-auth.guard.ts
import { Injectable, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';

// Re-export from canonical location — keeps backwards compat for any
// existing imports of IS_PUBLIC_KEY and Public from this file.
export { IS_PUBLIC_KEY, Public } from '../decorators/public.decorator';

/**
 * JwtAuthGuard
 *
 * Global guard registered in AppModule. Skips auth for routes decorated
 * with @Public() — all other routes require a valid JWT access token.
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>('isPublic', [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;
    return super.canActivate(context);
  }
}
