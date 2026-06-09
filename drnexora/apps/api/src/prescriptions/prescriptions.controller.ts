// src/prescriptions/prescriptions.controller.ts
import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  Res,
  UseGuards,
  HttpCode,
  HttpStatus,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import type { Response } from 'express';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PrescriptionsService } from './prescriptions.service';
import { PdfService } from '../pdf/pdf.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { JwtPayload } from '../common/types/jwt-payload.type';
import { CreatePrescriptionDto } from './dto/create-prescription.dto';
import { UpdatePrescriptionDto } from './dto/update-prescription.dto';
import type {
  PrescriptionResponse,
  PrescriptionHistoryResponse,
} from './dto/prescription-response.dto';

@ApiTags('Prescriptions')
@ApiBearerAuth()
@Controller('prescriptions')
@UseGuards(JwtAuthGuard)
export class PrescriptionsController {
  constructor(
    private readonly prescriptionsService: PrescriptionsService,
    private readonly pdfService: PdfService,
  ) {}

  /**
   * POST /prescriptions
   * Creates a new DRAFT prescription for a patient.
   * If an appointmentId is supplied and a prescription already exists for that
   * appointment, the existing prescription is returned (idempotent).
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(
    @CurrentUser() user: JwtPayload,
    @Body() dto: CreatePrescriptionDto,
  ): Promise<PrescriptionResponse> {
    return this.prescriptionsService.create(user.clinicId, user.sub, dto);
  }

  /**
   * GET /prescriptions/draft
   * Returns the current DRAFT for the given patientId (and optional
   * appointmentId). Creates a new empty DRAFT when none exists.
   *
   * Query params:
   *   patientId     — required
   *   appointmentId — optional
   */
  @Get('draft')
  getOrCreateDraft(
    @CurrentUser() user: JwtPayload,
    @Query('patientId') patientId: string,
    @Query('appointmentId') appointmentId?: string,
  ): Promise<PrescriptionResponse> {
    return this.prescriptionsService.getOrCreateDraft(
      user.clinicId,
      user.sub,
      patientId,
      appointmentId,
    );
  }

  /**
   * GET /prescriptions/history/:patientId
   * Paginated prescription history for a patient.
   *
   * Query params:
   *   limit  — default 20, max 100
   *   offset — default 0
   */
  @Get('history/:patientId')
  getHistory(
    @Param('patientId') patientId: string,
    @CurrentUser() user: JwtPayload,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
    @Query('offset', new DefaultValuePipe(0), ParseIntPipe) offset: number,
  ): Promise<PrescriptionHistoryResponse> {
    return this.prescriptionsService.getHistory(
      patientId,
      user.clinicId,
      limit,
      offset,
    );
  }

  /**
   * GET /prescriptions/:id
   * Returns full prescription by id.
   */
  @Get(':id')
  getById(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
  ): Promise<PrescriptionResponse> {
    return this.prescriptionsService.getById(id, user.clinicId, user.sub);
  }

  /**
   * PATCH /prescriptions/:id
   * Autosave — updates clinical fields and/or replaces the items array.
   * Only operates on DRAFT prescriptions.
   * All body fields are optional; omitting `items` leaves existing items untouched.
   */
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  update(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
    @Body() dto: UpdatePrescriptionDto,
  ): Promise<PrescriptionResponse> {
    return this.prescriptionsService.update(
      id,
      user.clinicId,
      user.sub,
      dto,
    );
  }

  /**
   * POST /prescriptions/:id/finalize
   * Transitions the prescription from DRAFT → FINAL.
   * Requires at least one prescription item.
   * Idempotent: returns the prescription unchanged if already FINAL.
   */
  @Post(':id/finalize')
  @HttpCode(HttpStatus.OK)
  finalize(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
  ): Promise<PrescriptionResponse> {
    return this.prescriptionsService.finalize(id, user.clinicId, user.sub);
  }

  /**
   * POST /prescriptions/:id/cancel
   * Cancels the prescription. Idempotent if already CANCELLED.
   */
  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  cancel(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
  ): Promise<PrescriptionResponse> {
    return this.prescriptionsService.cancel(id, user.clinicId, user.sub);
  }

  /**
   * GET /prescriptions/:id/pdf
   * Streams the finalized prescription as a downloadable PDF.
   */
  @ApiOperation({ summary: 'Download prescription as PDF' })
  @Get(':id/pdf')
  async downloadPdf(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
    @Res() res: Response,
  ): Promise<void> {
    return this.pdfService.streamPrescriptionPdf(id, user.clinicId, res);
  }
}
