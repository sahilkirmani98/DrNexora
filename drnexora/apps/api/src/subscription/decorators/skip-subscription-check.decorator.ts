// src/subscription/decorators/skip-subscription-check.decorator.ts
import { SetMetadata } from '@nestjs/common';

/**
 * Key used by SubscriptionActiveGuard to detect opt-out routes.
 */
export const SKIP_SUBSCRIPTION_CHECK_KEY = 'skipSubscriptionCheck' as const;

/**
 * @SkipSubscriptionCheck()
 *
 * Apply to a controller class or individual handler to bypass the
 * SubscriptionActiveGuard for that route.
 *
 * Use for:
 *  - Auth routes (login, refresh, logout)
 *  - Subscription status / payment submission endpoints themselves
 *  - Health-check endpoints
 *
 * @example
 *   @SkipSubscriptionCheck()
 *   @Public()
 *   @Post('auth/login')
 *   login() { ... }
 */
export const SkipSubscriptionCheck = (): MethodDecorator & ClassDecorator =>
  SetMetadata(SKIP_SUBSCRIPTION_CHECK_KEY, true);
