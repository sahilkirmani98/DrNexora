// src/consultations/consultations.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PrescriptionsService } from '../prescriptions/prescriptions.service';
import { MedicinesService } from '../medicines/medicines.service';
import type { CreateConsultationDto } from './dto/create-consultation.dto';
import type { ConsultationSessionResponse } from './dto/consultation-response.dto';

@Injectable()
export class ConsultationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly prescriptionsService: PrescriptionsService,
    private readonly medicinesService: MedicinesService,
  ) {}

  /**
   * Start or resume a consultation session.
   * - Finds or creates a DRAFT prescription for the patient/appointment.
   * - Returns the full session payload (prescription + presets).
   */
  async startSession(
    clinicId: string,
    doctorId: string,
    dto: CreateConsultationDto,
  ): Promise<ConsultationSessionResponse> {
    // Verify patient
    const patient = await this.prisma.patient.findFirst({
      where: { id: dto.patientId, clinicId, deletedAt: null },
      select: { id: true },
    });
    if (!patient) throw new NotFoundException(`Patient ${dto.patientId} not found`);

    const [prescription, dosagePresets] = await Promise.all([
      this.prescriptionsService.getOrCreateDraft(
        clinicId,
        doctorId,
        dto.patientId,
        dto.appointmentId,
      ),
      this.medicinesService.getDosagePresets(clinicId, doctorId),
    ]);

    return { prescription, dosagePresets };
  }

  /**
   * Resume an existing prescription session by prescription ID.
   */
  async getSession(
    prescriptionId: string,
    clinicId: string,
    doctorId: string,
  ): Promise<ConsultationSessionResponse> {
    const [prescription, dosagePresets] = await Promise.all([
      this.prescriptionsService.getById(prescriptionId, clinicId, doctorId),
      this.medicinesService.getDosagePresets(clinicId, doctorId),
    ]);

    return { prescription, dosagePresets };
  }

  /**
   * Get prescription history for a patient.
   */
  async getPatientHistory(
    patientId: string,
    clinicId: string,
    limit = 20,
    offset = 0,
  ) {
    return this.prescriptionsService.getHistory(patientId, clinicId, limit, offset);
  }
}
