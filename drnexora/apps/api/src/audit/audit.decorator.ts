// src/audit/audit.decorator.ts
import { SetMetadata } from '@nestjs/common';

/**
 * Metadata key used by AuditInterceptor to detect decorated handlers.
 */
export const AUDIT_META_KEY = 'audit_meta' as const;

export interface AuditMeta {
  /** AuditAction string — e.g. 'CREATE', 'UPDATE', 'DELETE' */
  action: string;
  /** Resource name — e.g. 'Medicine', 'Patient' */
  resource: string;
  /**
   * Optional function to extract the resourceId from the handler response.
   * Defaults to `result?.id`.
   */
  resourceIdFn?: (result: unknown) => string | undefined;
}

/**
 * @AuditLog(action, resource)
 *
 * Decorate a controller handler to automatically emit an AuditLog entry
 * after the handler completes successfully (via AuditInterceptor).
 *
 * @example
 *   @Post()
 *   @UseInterceptors(AuditInterceptor)
 *   @AuditLog('CREATE', 'Medicine')
 *   async create(@Body() dto: CreateMedicineDto) { ... }
 *
 *   @Delete(':id')
 *   @UseInterceptors(AuditInterceptor)
 *   @AuditLog('DELETE', 'Medicine', (res) => res?.id)
 *   async remove(@Param('id') id: string) { ... }
 */
export const AuditLog = (
  action: string,
  resource: string,
  resourceIdFn?: AuditMeta['resourceIdFn'],
): MethodDecorator =>
  SetMetadata(AUDIT_META_KEY, { action, resource, resourceIdFn } satisfies AuditMeta);
