// src/audit/audit.interceptor.ts
import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import type { Request } from 'express';
import { AuditService } from './audit.service';
import type { AuditContext } from './audit.service';
import { AUDIT_META_KEY, type AuditMeta } from './audit.decorator';
import type { JwtPayload } from '../common/types/jwt-payload.type';
import type { AuditAction } from '@prisma/client';

/**
 * AuditInterceptor
 *
 * Apply at controller or method level alongside @AuditLog() to automatically
 * emit an AuditLog entry after a successful handler response.
 *
 * Requires AuditInterceptor to be provided in the module (AuditModule exports it).
 *
 * @example
 *   // Controller-level (all methods):
 *   @UseInterceptors(AuditInterceptor)
 *   @Controller('admin/medicines')
 *   export class MedicinesAdminController { ... }
 *
 *   // Method-level:
 *   @Post()
 *   @UseInterceptors(AuditInterceptor)
 *   @AuditLog('CREATE', 'Medicine')
 *   async create(@Body() dto: CreateMedicineDto) { ... }
 */
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(
    private readonly auditService: AuditService,
    private readonly reflector: Reflector,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const meta = this.reflector.get<AuditMeta | undefined>(
      AUDIT_META_KEY,
      context.getHandler(),
    );

    // No @AuditLog() on this handler — pass through transparently
    if (!meta) return next.handle();

    const req = context
      .switchToHttp()
      .getRequest<Request & { user?: JwtPayload }>();

    const user = req.user;

    const ctx: AuditContext = {
      userId:    user?.sub,
      clinicId:  user?.clinicId,
      ip:        req.ip ?? req.socket?.remoteAddress,
      userAgent: req.headers['user-agent'],
    };

    // Capture request body as "before" for mutations
    const before = meta.action !== 'CREATE'
      ? (req.body as Record<string, unknown> | undefined)
      : undefined;

    return next.handle().pipe(
      tap((result: unknown) => {
        const resourceId = meta.resourceIdFn
          ? meta.resourceIdFn(result)
          : ((result as Record<string, unknown> | null)?.['id'] as string | undefined);

        // Fire-and-forget — never crash the response
        void this.auditService.log(
          ctx,
          meta.action as AuditAction,
          meta.resource,
          resourceId,
          before,
          result as Record<string, unknown> | undefined,
        );
      }),
    );
  }
}
