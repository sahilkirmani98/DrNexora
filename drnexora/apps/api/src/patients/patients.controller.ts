// src/patients/patients.controller.ts
import {
  Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards, HttpCode, HttpStatus,
} from '@nestjs/common';
import { PatientsService } from './patients.service';
import { CreatePatientDto } from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { SearchPatientsDto } from './dto/search-patients.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles, RequireSameClinic } from '../auth/roles.guard';
import { UserRole } from '@prisma/client';
import type { JwtPayload } from '../common/types/jwt-payload.type';

@Controller('patients')
@RequireSameClinic()
export class PatientsController {
  constructor(private readonly patientsService: PatientsService) {}

  /** POST /patients — register a new patient */
  @Post()
  @Roles(UserRole.CLINIC_ADMIN, UserRole.DOCTOR, UserRole.RECEPTIONIST, UserRole.NURSE)
  @HttpCode(HttpStatus.CREATED)
  create(@CurrentUser() user: JwtPayload, @Body() dto: CreatePatientDto) {
    return this.patientsService.create(user.clinicId, dto);
  }

  /** GET /patients?q=&limit=&offset= — search / list patients */
  @Get()
  @Roles(UserRole.CLINIC_ADMIN, UserRole.DOCTOR, UserRole.RECEPTIONIST, UserRole.NURSE, UserRole.PHARMACIST)
  findAll(@CurrentUser() user: JwtPayload, @Query() dto: SearchPatientsDto) {
    return this.patientsService.findAll(user.clinicId, dto);
  }

  /** GET /patients/:id */
  @Get(':id')
  @Roles(UserRole.CLINIC_ADMIN, UserRole.DOCTOR, UserRole.RECEPTIONIST, UserRole.NURSE, UserRole.PHARMACIST)
  findById(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.patientsService.findById(id, user.clinicId);
  }

  /** PATCH /patients/:id */
  @Patch(':id')
  @Roles(UserRole.CLINIC_ADMIN, UserRole.DOCTOR, UserRole.RECEPTIONIST, UserRole.NURSE)
  update(@Param('id') id: string, @CurrentUser() user: JwtPayload, @Body() dto: UpdatePatientDto) {
    return this.patientsService.update(id, user.clinicId, dto);
  }

  /** DELETE /patients/:id — soft delete */
  @Delete(':id')
  @Roles(UserRole.CLINIC_ADMIN)
  @HttpCode(HttpStatus.OK)
  softDelete(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.patientsService.softDelete(id, user.clinicId);
  }
}
