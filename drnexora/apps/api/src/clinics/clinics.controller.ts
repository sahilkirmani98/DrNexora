// src/clinics/clinics.controller.ts
import {
  Controller, Get, Post, Patch, Param, Body, Query,
  UseGuards, HttpCode, HttpStatus, ParseIntPipe, DefaultValuePipe,
} from '@nestjs/common';
import { ClinicsService } from './clinics.service';
import { CreateClinicDto } from './dto/create-clinic.dto';
import { UpdateClinicDto } from './dto/update-clinic.dto';
import { Roles } from '../auth/roles.guard';
import { SkipSubscriptionCheck } from '../subscription/decorators/skip-subscription-check.decorator';
import { UserRole } from '@prisma/client';

/**
 * ClinicsController — /api/v1/clinics
 *
 * POST   /clinics              — SUPER_ADMIN: onboard new clinic (public-ish, skips sub check)
 * GET    /clinics              — SUPER_ADMIN: list all clinics
 * GET    /clinics/:id          — SUPER_ADMIN | CLINIC_ADMIN: get clinic details
 * PATCH  /clinics/:id          — SUPER_ADMIN | CLINIC_ADMIN: update settings
 */
@Controller('clinics')
export class ClinicsController {
  constructor(private readonly clinicsService: ClinicsService) {}

  /** Onboard a new clinic (creates clinic + admin user + subscription trial) */
  @Post()
  @SkipSubscriptionCheck()
  @Roles(UserRole.SUPER_ADMIN)
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreateClinicDto) {
    return this.clinicsService.create(dto);
  }

  /** List all clinics — SUPER_ADMIN only */
  @Get()
  @Roles(UserRole.SUPER_ADMIN)
  findAll(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('pageSize', new DefaultValuePipe(25), ParseIntPipe) pageSize: number,
  ) {
    return this.clinicsService.findAll(page, pageSize);
  }

  /** Get clinic by ID */
  @Get(':id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.CLINIC_ADMIN)
  findById(@Param('id') id: string) {
    return this.clinicsService.findById(id);
  }

  /** Update clinic settings */
  @Patch(':id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.CLINIC_ADMIN)
  update(@Param('id') id: string, @Body() dto: UpdateClinicDto) {
    return this.clinicsService.update(id, dto);
  }
}
