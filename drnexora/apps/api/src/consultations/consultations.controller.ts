// src/consultations/consultations.controller.ts
import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ConsultationsService } from './consultations.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { JwtPayload } from '../common/types/jwt-payload.type';
import { CreateConsultationDto } from './dto/create-consultation.dto';
import type { ConsultationSessionResponse } from './dto/consultation-response.dto';
import type { PrescriptionHistoryResponse } from '../prescriptions/dto/prescription-response.dto';

@Controller('consultations')
@UseGuards(JwtAuthGuard)
export class ConsultationsController {
  constructor(private readonly consultationsService: ConsultationsService) {}

  /**
   * POST /consultations
   * Start or resume a consultation session.
   * Creates a DRAFT prescription if none exists for this patient/appointment.
   * Returns full session payload: { prescription, dosagePresets }.
   */
  @Post()
  @HttpCode(HttpStatus.OK)
  startSession(
    @CurrentUser() user: JwtPayload,
    @Body() dto: CreateConsultationDto,
  ): Promise<ConsultationSessionResponse> {
    return this.consultationsService.startSession(user.clinicId, user.sub, dto);
  }

  /**
   * GET /consultations/:prescriptionId
   * Resume session from a specific prescription ID.
   */
  @Get(':prescriptionId')
  getSession(
    @Param('prescriptionId') prescriptionId: string,
    @CurrentUser() user: JwtPayload,
  ): Promise<ConsultationSessionResponse> {
    return this.consultationsService.getSession(
      prescriptionId,
      user.clinicId,
      user.sub,
    );
  }

  /**
   * GET /consultations/history/:patientId
   * Returns the prescription history list for PrescriptionHistoryList component.
   */
  @Get('history/:patientId')
  getHistory(
    @Param('patientId') patientId: string,
    @CurrentUser() user: JwtPayload,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ): Promise<PrescriptionHistoryResponse> {
    return this.consultationsService.getPatientHistory(
      patientId,
      user.clinicId,
      limit,
      offset,
    );
  }
}
