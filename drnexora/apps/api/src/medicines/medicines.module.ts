// src/medicines/medicines.module.ts
import { Module } from '@nestjs/common';
import { MedicinesService }          from './medicines.service';
import { MedicinesController }       from './medicines.controller';
import { MedicinesAdminController }  from './medicines-admin.controller';

/**
 * MedicinesModule
 *
 * AuditModule is @Global() — AuditService and AuditInterceptor are available
 * for injection without explicit import here.
 *
 * MedicinesAdminController uses @UseInterceptors(AuditInterceptor) +
 * @AuditLog() on write operations for automatic audit trail.
 */
@Module({
  controllers: [MedicinesController, MedicinesAdminController],
  providers:   [MedicinesService],
  exports:     [MedicinesService],
})
export class MedicinesModule {}
