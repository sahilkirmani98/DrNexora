// src/medicines/medicines-admin.controller.ts
import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, Query, UseGuards, HttpCode, HttpStatus,
  ForbiddenException, NotFoundException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { Roles } from '../auth/roles.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { JwtPayload } from '../common/types/jwt-payload.type';
import { AuditService } from '../audit/audit.service';
import { AuditAction } from '@prisma/client';
import { CreateMedicineAdminDto, UpdateMedicineAdminDto } from './dto/admin-medicine.dto';

function buildSearchTokens(m: {
  name: string; genericName?: string | null; brandName?: string | null;
}): string {
  return [m.name, m.genericName, m.brandName]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

@ApiTags('Medicines Admin')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Roles(UserRole.CLINIC_ADMIN)
@Controller('admin/medicines')
export class MedicinesAdminController {
  constructor(
    private readonly prisma:   PrismaService,
    private readonly audit:    AuditService,
  ) {}

  @ApiOperation({ summary: 'List all medicines for clinic (including inactive)' })
  @Get()
  async list(
    @CurrentUser() user: JwtPayload,
    @Query('includeInactive') includeInactive?: string,
  ) {
    const showAll = includeInactive === 'true';
    const medicines = await this.prisma.medicine.findMany({
      where: {
        clinicId:  user.clinicId,
        ...(showAll ? {} : { isActive: true }),
      },
      include: { category: { select: { id: true, name: true, colorHex: true } } },
      orderBy: { name: 'asc' },
    });
    return { success: true, data: medicines, total: medicines.length };
  }

  @ApiOperation({ summary: 'Create a new medicine' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(
    @CurrentUser() user: JwtPayload,
    @Body() dto: CreateMedicineAdminDto,
  ) {
    const medicine = await this.prisma.medicine.create({
      data: {
        clinicId:    user.clinicId,
        name:        dto.name,
        genericName: dto.genericName,
        brandName:   dto.brandName,
        strength:    dto.strength,
        type:        dto.type        ?? 'TABLET',
        route:       dto.route       ?? 'ORAL',
        manufacturer: dto.manufacturer,
        composition:  dto.composition,
        categoryId:   dto.categoryId,
        searchTokens: buildSearchTokens(dto),
      },
    });

    await this.audit.log(
      { userId: user.sub, clinicId: user.clinicId },
      AuditAction.CREATE,
      'medicine',
      medicine.id,
      undefined,
      { name: medicine.name },
    );

    return { success: true, data: medicine };
  }

  @ApiOperation({ summary: 'Update a medicine' })
  @Patch(':id')
  async update(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
    @Body() dto: UpdateMedicineAdminDto,
  ) {
    const existing = await this.prisma.medicine.findFirst({
      where: { id, clinicId: user.clinicId },
    });
    if (!existing) throw new NotFoundException('Medicine not found');

    const updated = await this.prisma.medicine.update({
      where: { id },
      data: {
        ...(dto.name         !== undefined ? { name:         dto.name         } : {}),
        ...(dto.genericName  !== undefined ? { genericName:  dto.genericName  } : {}),
        ...(dto.brandName    !== undefined ? { brandName:    dto.brandName    } : {}),
        ...(dto.strength     !== undefined ? { strength:     dto.strength     } : {}),
        ...(dto.type         !== undefined ? { type:         dto.type         } : {}),
        ...(dto.route        !== undefined ? { route:        dto.route        } : {}),
        ...(dto.manufacturer !== undefined ? { manufacturer: dto.manufacturer } : {}),
        ...(dto.composition  !== undefined ? { composition:  dto.composition  } : {}),
        ...(dto.categoryId   !== undefined ? { categoryId:   dto.categoryId   } : {}),
        ...(dto.isActive     !== undefined ? { isActive:     dto.isActive     } : {}),
        searchTokens: buildSearchTokens({
          name:        dto.name        ?? existing.name,
          genericName: dto.genericName ?? existing.genericName,
          brandName:   dto.brandName   ?? existing.brandName,
        }),
      },
    });

    await this.audit.log(
      { userId: user.sub, clinicId: user.clinicId },
      AuditAction.UPDATE,
      'medicine',
      id,
      { name: existing.name, isActive: existing.isActive },
      { name: updated.name,  isActive: updated.isActive  },
    );

    return { success: true, data: updated };
  }

  @ApiOperation({ summary: 'Deactivate a medicine (soft delete)' })
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async deactivate(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
  ) {
    const existing = await this.prisma.medicine.findFirst({
      where: { id, clinicId: user.clinicId },
    });
    if (!existing) throw new NotFoundException('Medicine not found');

    await this.prisma.medicine.update({
      where: { id },
      data:  { isActive: false, deletedAt: new Date() },
    });

    await this.audit.log(
      { userId: user.sub, clinicId: user.clinicId },
      AuditAction.DELETE,
      'medicine',
      id,
      { name: existing.name },
    );

    return { success: true, message: 'Medicine deactivated' };
  }
}
