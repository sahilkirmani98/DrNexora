// src/audit/audit.module.ts
import { Global, Module } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuditService }      from './audit.service';
import { AuditController }   from './audit.controller';
import { AuditInterceptor }  from './audit.interceptor';

/**
 * AuditModule — @Global()
 *
 * Registered globally in AppModule. AuditService and AuditInterceptor
 * are available for injection anywhere without re-importing AuditModule.
 *
 * Usage in any controller:
 *   @UseInterceptors(AuditInterceptor)
 *   @AuditLog('CREATE', 'Patient')
 *   async create(...) {}
 */
@Global()
@Module({
  controllers: [AuditController],
  providers: [
    AuditService,
    AuditInterceptor,
    Reflector,          // AuditInterceptor needs Reflector injected
  ],
  exports: [
    AuditService,
    AuditInterceptor,
  ],
})
export class AuditModule {}
