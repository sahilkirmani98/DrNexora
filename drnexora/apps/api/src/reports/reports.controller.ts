// src/reports/reports.controller.ts
import {
  Controller, Get, Query, UseGuards, ParseIntPipe, DefaultValuePipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { JwtPayload } from '../common/types/jwt-payload.type';

@ApiTags('Reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @ApiOperation({ summary: 'Dashboard summary stats' })
  @Get('summary')
  summary(@CurrentUser() user: JwtPayload) {
    return this.reportsService.summary(user.clinicId);
  }

  @ApiOperation({ summary: 'Prescriptions per day (final)' })
  @ApiQuery({ name: 'days', required: false, example: 30 })
  @Get('prescriptions-per-day')
  prescriptionsPerDay(
    @CurrentUser() user: JwtPayload,
    @Query('days', new DefaultValuePipe(30), ParseIntPipe) days: number,
  ) {
    return this.reportsService.prescriptionsPerDay(user.clinicId, days);
  }

  @ApiOperation({ summary: 'Prescriptions per doctor' })
  @Get('prescriptions-per-doctor')
  prescriptionsPerDoctor(
    @CurrentUser() user: JwtPayload,
    @Query('days', new DefaultValuePipe(30), ParseIntPipe) days: number,
  ) {
    return this.reportsService.prescriptionsPerDoctor(user.clinicId, days);
  }

  @ApiOperation({ summary: 'Patient visit counts' })
  @Get('patient-visits')
  patientVisits(
    @CurrentUser() user: JwtPayload,
    @Query('days', new DefaultValuePipe(30), ParseIntPipe) days: number,
  ) {
    return this.reportsService.patientVisitCount(user.clinicId, days);
  }

  @ApiOperation({ summary: 'Top medicines by prescription count' })
  @Get('top-medicines')
  topMedicines(
    @CurrentUser() user: JwtPayload,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
    @Query('days',  new DefaultValuePipe(30), ParseIntPipe) days:  number,
  ) {
    return this.reportsService.topMedicines(user.clinicId, limit, days);
  }
}
