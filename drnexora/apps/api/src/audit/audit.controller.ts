// src/audit/audit.controller.ts
import {
  Controller, Get, Query, UseGuards, ParseIntPipe, DefaultValuePipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { AuditService } from './audit.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { Roles } from '../auth/roles.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { JwtPayload } from '../common/types/jwt-payload.type';

@ApiTags('Audit Logs')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Roles(UserRole.CLINIC_ADMIN)
@Controller('admin/audit-logs')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @ApiOperation({ summary: 'Query audit log (CLINIC_ADMIN only)' })
  @Get()
  list(
    @CurrentUser() user: JwtPayload,
    @Query('resource')                                    resource?: string,
    @Query('userId')                                      userId?:   string,
    @Query('limit',  new DefaultValuePipe(50), ParseIntPipe) limit: number = 50,
    @Query('offset', new DefaultValuePipe(0),  ParseIntPipe) offset: number = 0,
  ) {
    return this.auditService.query(user.clinicId, { resource, userId, limit, offset });
  }
}
