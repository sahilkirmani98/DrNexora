// src/audit/audit.service.ts
import { Injectable } from '@nestjs/common';
import { AuditAction } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export interface AuditContext {
  userId?: string;
  clinicId?: string;
  ip?: string;
  userAgent?: string;
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async log(
    ctx: AuditContext,
    action: AuditAction,
    resource: string,
    resourceId?: string,
    before?: unknown,
    after?: unknown,
  ): Promise<void> {
    try {
      await this.prisma.auditLog.create({
        data: {
          clinicId:   ctx.clinicId,
          userId:     ctx.userId,
          action,
          resource,
          resourceId,
          before:     before   ? (before  as object) : undefined,
          after:      after    ? (after   as object) : undefined,
          ip:         ctx.ip,
          userAgent:  ctx.userAgent,
        },
      });
    } catch {
      // Audit failure must never crash the main flow
    }
  }

  async query(
    clinicId: string,
    opts: { resource?: string; userId?: string; limit?: number; offset?: number },
  ) {
    const where = {
      clinicId,
      ...(opts.resource ? { resource: opts.resource } : {}),
      ...(opts.userId   ? { userId:   opts.userId   } : {}),
    };
    const [data, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take:   opts.limit  ?? 50,
        skip:   opts.offset ?? 0,
      }),
      this.prisma.auditLog.count({ where }),
    ]);
    return { data, total, limit: opts.limit ?? 50, offset: opts.offset ?? 0 };
  }
}
