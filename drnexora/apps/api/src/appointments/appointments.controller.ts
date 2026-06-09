// src/appointments/appointments.controller.ts
import {
  Controller, Get, Post, Patch, Param, Body, Query, HttpCode, HttpStatus,
} from '@nestjs/common';
import { AppointmentsService } from './appointments.service';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { UpdateAppointmentDto } from './dto/update-appointment.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles, RequireSameClinic } from '../auth/roles.guard';
import { UserRole } from '@prisma/client';
import type { JwtPayload } from '../common/types/jwt-payload.type';

@Controller('appointments')
@RequireSameClinic()
export class AppointmentsController {
  constructor(private readonly appointmentsService: AppointmentsService) {}

  @Post()
  @Roles(UserRole.CLINIC_ADMIN, UserRole.DOCTOR, UserRole.RECEPTIONIST)
  @HttpCode(HttpStatus.CREATED)
  create(@CurrentUser() user: JwtPayload, @Body() dto: CreateAppointmentDto) {
    return this.appointmentsService.create(user.clinicId, dto);
  }

  @Get()
  @Roles(UserRole.CLINIC_ADMIN, UserRole.DOCTOR, UserRole.RECEPTIONIST, UserRole.NURSE)
  findAll(
    @CurrentUser() user: JwtPayload,
    @Query('doctorId') doctorId?: string,
    @Query('date') date?: string,
  ) {
    return this.appointmentsService.findAll(user.clinicId, doctorId, date);
  }

  @Get(':id')
  @Roles(UserRole.CLINIC_ADMIN, UserRole.DOCTOR, UserRole.RECEPTIONIST, UserRole.NURSE)
  findById(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.appointmentsService.findById(id, user.clinicId);
  }

  @Patch(':id')
  @Roles(UserRole.CLINIC_ADMIN, UserRole.DOCTOR, UserRole.RECEPTIONIST)
  update(@Param('id') id: string, @CurrentUser() user: JwtPayload, @Body() dto: UpdateAppointmentDto) {
    return this.appointmentsService.update(id, user.clinicId, dto);
  }

  @Post(':id/cancel')
  @Roles(UserRole.CLINIC_ADMIN, UserRole.DOCTOR, UserRole.RECEPTIONIST)
  @HttpCode(HttpStatus.OK)
  cancel(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.appointmentsService.cancel(id, user.clinicId);
  }
}
