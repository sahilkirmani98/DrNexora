// src/auth/roles.guard.ts
import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  SetMetadata,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '@prisma/client';
import type { Request } from 'express';
import type { JwtPayload } from '../common/types/jwt-payload.type';

// ── Re-export Role enum alias ─────────────────────────────────────────────────

/**
 * Role is a direct re-export of Prisma's UserRole enum.
 * Import from here throughout the codebase so role references
 * stay in sync with the database without importing @prisma/client everywhere.
 */
export { UserRole as Role };

// ── Role hierarchy ────────────────────────────────────────────────────────────

/**
 * Numeric privilege level per role.
 * A user with a higher level satisfies guards that require a lower level.
 *
 * SUPER_ADMIN  — cross-clinic platform administrator
 * CLINIC_ADMIN — full control within a single clinic
 * DOCTOR       — clinical operations (prescriptions, consultations)
 * NURSE        — clinical support (read prescriptions, update vitals)
 * PHARMACIST   — dispense/verify medicines
 * RECEPTIONIST — scheduling and patient registration
 * LAB_TECHNICIAN — lab orders and results
 */
const ROLE_LEVEL: Record<UserRole, number> = {
  [UserRole.SUPER_ADMIN]:    100,
  [UserRole.CLINIC_ADMIN]:    80,
  [UserRole.DOCTOR]:          60,
  [UserRole.NURSE]:           40,
  [UserRole.PHARMACIST]:      40,
  [UserRole.RECEPTIONIST]:    20,
  [UserRole.LAB_TECHNICIAN]:  20,
};

/**
 * Returns true if `userRole` meets or exceeds the privilege of `requiredRole`.
 */
export function hasMinimumRole(userRole: UserRole, requiredRole: UserRole): boolean {
  return (ROLE_LEVEL[userRole] ?? 0) >= (ROLE_LEVEL[requiredRole] ?? 0);
}

// ── Metadata keys ─────────────────────────────────────────────────────────────

export const ROLES_KEY = 'roles' as const;

/**
 * Whether the guard should check clinic-scoping in addition to role level.
 * SUPER_ADMIN always bypasses clinic checks.
 */
export const REQUIRE_SAME_CLINIC_KEY = 'requireSameClinic' as const;

// ── Decorators ────────────────────────────────────────────────────────────────

/**
 * Declare which roles may access a handler or controller.
 * Supports exact-match AND minimum-level semantics.
 *
 * @example  Exact list (any of):
 *   @Roles(UserRole.DOCTOR, UserRole.NURSE)
 *
 * @example  Minimum level (role or higher):
 *   @Roles(UserRole.CLINIC_ADMIN)   // CLINIC_ADMIN + SUPER_ADMIN pass
 */
export const Roles = (...roles: UserRole[]): MethodDecorator & ClassDecorator =>
  SetMetadata(ROLES_KEY, roles);

/**
 * Require that the acting user's `clinicId` matches the route's clinic context.
 * Apply on controllers or handlers that operate within a specific clinic.
 *
 * SUPER_ADMIN always bypasses this check.
 *
 * @example
 *   @RequireSameClinic()
 *   @Roles(UserRole.CLINIC_ADMIN, UserRole.DOCTOR)
 *   @Controller('clinics/:clinicId/patients')
 *   export class PatientsController { ... }
 */
export const RequireSameClinic = (): MethodDecorator & ClassDecorator =>
  SetMetadata(REQUIRE_SAME_CLINIC_KEY, true);

// ── Guard ─────────────────────────────────────────────────────────────────────

/**
 * RolesGuard — enforces @Roles() and @RequireSameClinic() metadata.
 *
 * Must be applied AFTER JwtAuthGuard (or registered globally after it) so
 * that `request.user` is already populated by the JWT strategy.
 *
 * Registration options:
 *
 *   A) Global (AppModule) — applies everywhere after JwtAuthGuard:
 *      { provide: APP_GUARD, useClass: RolesGuard }
 *
 *   B) Per controller:
 *      @UseGuards(JwtAuthGuard, RolesGuard)
 *
 * If a route has no @Roles() annotation, the guard passes all authenticated
 * users through — role restriction is opt-in.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  private readonly logger = new Logger(RolesGuard.name);

  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[] | undefined>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    // No @Roles() annotation → allow all authenticated users
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const req = context
      .switchToHttp()
      .getRequest<Request & { user: JwtPayload; params: Record<string, string> }>();

    const user = req.user;

    if (!user?.role) {
      throw new ForbiddenException('User role could not be determined');
    }

    const userRole = user.role as UserRole;

    // ── Role check ──────────────────────────────────────────────────────────
    const roleAllowed = requiredRoles.some((required) =>
      userRole === required || hasMinimumRole(userRole, required),
    );

    if (!roleAllowed) {
      this.logger.warn(
        `Access denied: user ${user.sub} (${userRole}) tried to access a route requiring [${requiredRoles.join(', ')}]`,
      );
      throw new ForbiddenException(
        `Your role (${userRole}) does not have access to this resource`,
      );
    }

    // ── Clinic-scope check ──────────────────────────────────────────────────
    const requireSameClinic = this.reflector.getAllAndOverride<boolean | undefined>(
      REQUIRE_SAME_CLINIC_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (requireSameClinic && userRole !== UserRole.SUPER_ADMIN) {
      const routeClinicId =
        req.params['clinicId'] ??
        (req.body as Record<string, unknown> | undefined)?.['clinicId'];

      if (
        routeClinicId !== undefined &&
        typeof routeClinicId === 'string' &&
        routeClinicId !== user.clinicId
      ) {
        this.logger.warn(
          `Clinic scope violation: user ${user.sub} (clinic: ${user.clinicId}) tried to access clinic ${routeClinicId}`,
        );
        throw new ForbiddenException(
          'You do not have permission to access resources for this clinic',
        );
      }
    }

    return true;
  }
}
