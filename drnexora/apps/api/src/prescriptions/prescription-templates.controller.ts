// src/prescriptions/prescription-templates.controller.ts
import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, UseGuards, HttpCode, HttpStatus,
} from '@nestjs/common';
import {
  ApiTags, ApiOperation, ApiBearerAuth,
  ApiProperty, ApiPropertyOptional,
} from '@nestjs/swagger';
import {
  IsString, IsArray, IsOptional, IsBoolean, MinLength,
} from 'class-validator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { JwtPayload } from '../common/types/jwt-payload.type';
import { PrismaService } from '../prisma/prisma.service';

// ── DTOs ──────────────────────────────────────────────────────────────────────

class CreateTemplateDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  name!: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  diagnosis?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  advice?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isShared?: boolean;
}

class UpdateTemplateDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(1)
  name?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  diagnosis?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  advice?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isShared?: boolean;
}

// ── Controller ────────────────────────────────────────────────────────────────

@ApiTags('Prescription Templates')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('prescription-templates')
export class PrescriptionTemplatesController {
  constructor(private readonly prisma: PrismaService) {}

  @ApiOperation({ summary: 'List all templates for the current doctor' })
  @Get()
  async list(@CurrentUser() user: JwtPayload) {
    const templates = await this.prisma.prescriptionTemplate.findMany({
      where:   { clinicId: user.clinicId, doctorId: user.sub },
      orderBy: [{ usageCount: 'desc' }, { name: 'asc' }],
      take:    100,
    });
    return {
      success: true,
      data: templates.map(t => ({
        id:         t.id,
        name:       t.name,
        diagnosis:  t.diagnosis,
        advice:     t.advice,
        isShared:   t.isShared,
        usageCount: t.usageCount,
        createdAt:  t.createdAt,
        updatedAt:  t.updatedAt,
      })),
    };
  }

  @ApiOperation({ summary: 'Create a prescription template' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(
    @CurrentUser() user: JwtPayload,
    @Body() dto: CreateTemplateDto,
  ) {
    const template = await this.prisma.prescriptionTemplate.create({
      data: {
        clinicId:  user.clinicId,
        doctorId:  user.sub,
        name:      dto.name,
        diagnosis: dto.diagnosis ?? [],
        advice:    dto.advice,
        isShared:  dto.isShared ?? false,
      },
    });
    return { success: true, data: template };
  }

  @ApiOperation({ summary: 'Update a prescription template' })
  @Patch(':id')
  async update(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
    @Body() dto: UpdateTemplateDto,
  ) {
    // Ensure ownership
    const existing = await this.prisma.prescriptionTemplate.findFirst({
      where: { id, clinicId: user.clinicId, doctorId: user.sub },
    });
    if (!existing) {
      return { success: false, message: 'Template not found' };
    }

    const updated = await this.prisma.prescriptionTemplate.update({
      where: { id },
      data:  {
        ...(dto.name      !== undefined ? { name:      dto.name      } : {}),
        ...(dto.diagnosis !== undefined ? { diagnosis: dto.diagnosis } : {}),
        ...(dto.advice    !== undefined ? { advice:    dto.advice    } : {}),
        ...(dto.isShared  !== undefined ? { isShared:  dto.isShared  } : {}),
      },
    });
    return { success: true, data: updated };
  }

  @ApiOperation({ summary: 'Delete a prescription template' })
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async remove(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
  ) {
    const existing = await this.prisma.prescriptionTemplate.findFirst({
      where: { id, clinicId: user.clinicId, doctorId: user.sub },
    });
    if (!existing) {
      return { success: false, message: 'Template not found' };
    }
    await this.prisma.prescriptionTemplate.delete({ where: { id } });
    return { success: true, message: 'Template deleted' };
  }

  @ApiOperation({ summary: 'Apply a template (increments usageCount)' })
  @Post(':id/apply')
  @HttpCode(HttpStatus.OK)
  async apply(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
  ) {
    const template = await this.prisma.prescriptionTemplate.findFirst({
      where: { id, clinicId: user.clinicId },
    });
    if (!template) {
      return { success: false, message: 'Template not found' };
    }
    const updated = await this.prisma.prescriptionTemplate.update({
      where: { id },
      data:  { usageCount: { increment: 1 } },
    });
    return {
      success: true,
      data: {
        id:        updated.id,
        name:      updated.name,
        diagnosis: updated.diagnosis,
        advice:    updated.advice,
        usageCount: updated.usageCount,
      },
    };
  }
}
