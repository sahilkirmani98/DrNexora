// src/prescriptions/prescriptions.service.ts
import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MedicinesService } from '../medicines/medicines.service';
import type { CreatePrescriptionDto } from './dto/create-prescription.dto';
import type { UpdatePrescriptionDto } from './dto/update-prescription.dto';
import type {
  PrescriptionResponse,
  PrescriptionItemResponse,
  PrescriptionHistoryResponse,
} from './dto/prescription-response.dto';
import { PrescriptionStatus } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';

// ── Utility ───────────────────────────────────────────────────────────────────

function decimalToNumber(v: Decimal | number): number {
  return typeof v === 'number' ? v : parseFloat(v.toString());
}

// ── Prisma select shapes ──────────────────────────────────────────────────────

const PATIENT_SELECT = {
  id: true,
  uhid: true,
  firstName: true,
  lastName: true,
  age: true,
  gender: true,
  bloodGroup: true,
  phone: true,
  allergies: true,
  chronicConditions: true,
} as const;

const DOCTOR_SELECT = {
  id: true,
  firstName: true,
  lastName: true,
  role: true,
  doctorProfile: {
    select: {
      registrationNumber: true,
      qualifications: true,
      specialization: true,
    },
  },
} as const;

const ITEM_SELECT = {
  id: true,
  medicineId: true,
  medicineName: true,
  genericName: true,
  strength: true,
  medicineType: true,
  route: true,
  dosageNotation: true,
  morningDose: true,
  afternoonDose: true,
  nightDose: true,
  timing: true,
  durationDays: true,
  durationLabel: true,
  quantity: true,
  instructions: true,
  sortOrder: true,
} as const;

const PRESCRIPTION_SELECT = {
  id: true,
  prescriptionNumber: true,
  clinicId: true,
  patientId: true,
  doctorId: true,
  appointmentId: true,
  status: true,
  diagnosis: true,
  complaints: true,
  advice: true,
  examinationFindings: true,
  notes: true,
  followUpDate: true,
  followUpNotes: true,
  finalizedAt: true,
  createdAt: true,
  updatedAt: true,
  items: { select: ITEM_SELECT, orderBy: { sortOrder: 'asc' as const } },
  patient: { select: PATIENT_SELECT },
  doctor: { select: DOCTOR_SELECT },
} as const;

// ── Raw Prisma types inferred from selects ────────────────────────────────────

type RawItem = {
  id: string;
  medicineId: string | null;
  medicineName: string;
  genericName: string | null;
  strength: string | null;
  medicineType: string;
  route: string;
  dosageNotation: string;
  morningDose: Decimal;
  afternoonDose: Decimal;
  nightDose: Decimal;
  timing: string;
  durationDays: number | null;
  durationLabel: string | null;
  quantity: number | null;
  instructions: string | null;
  sortOrder: number;
};

type RawPrescription = {
  id: string;
  prescriptionNumber: string;
  clinicId: string;
  patientId: string;
  doctorId: string;
  appointmentId: string | null;
  status: string;
  diagnosis: string[];
  complaints: string | null;
  advice: string | null;
  examinationFindings: string | null;
  notes: string | null;
  followUpDate: Date | null;
  followUpNotes: string | null;
  finalizedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  items: RawItem[];
  patient: {
    id: string;
    uhid: string;
    firstName: string;
    lastName: string;
    age: number | null;
    gender: string;
    bloodGroup: string;
    phone: string | null;
    allergies: string[];
    chronicConditions: string[];
  };
  doctor: {
    id: string;
    firstName: string;
    lastName: string;
    role: string;
    doctorProfile: {
      registrationNumber: string;
      qualifications: string[];
      specialization: string | null;
    } | null;
  };
};

// ── Mappers ───────────────────────────────────────────────────────────────────

function mapItem(item: RawItem): PrescriptionItemResponse {
  return {
    id: item.id,
    medicineId: item.medicineId,
    medicineName: item.medicineName,
    genericName: item.genericName,
    strength: item.strength,
    medicineType: item.medicineType as PrescriptionItemResponse['medicineType'],
    route: item.route as PrescriptionItemResponse['route'],
    dosageNotation: item.dosageNotation,
    morningDose: decimalToNumber(item.morningDose),
    afternoonDose: decimalToNumber(item.afternoonDose),
    nightDose: decimalToNumber(item.nightDose),
    timing: item.timing as PrescriptionItemResponse['timing'],
    durationDays: item.durationDays,
    durationLabel: item.durationLabel,
    quantity: item.quantity,
    instructions: item.instructions,
    sortOrder: item.sortOrder,
  };
}

function mapPrescription(raw: RawPrescription): PrescriptionResponse {
  return {
    id: raw.id,
    prescriptionNumber: raw.prescriptionNumber,
    clinicId: raw.clinicId,
    patientId: raw.patientId,
    doctorId: raw.doctorId,
    appointmentId: raw.appointmentId,
    status: raw.status as PrescriptionStatus,
    diagnosis: raw.diagnosis,
    complaints: raw.complaints,
    advice: raw.advice,
    examinationFindings: raw.examinationFindings,
    notes: raw.notes,
    followUpDate: raw.followUpDate?.toISOString().split('T')[0] ?? null,
    followUpNotes: raw.followUpNotes,
    items: raw.items.map(mapItem),
    patient: {
      id: raw.patient.id,
      uhid: raw.patient.uhid,
      firstName: raw.patient.firstName,
      lastName: raw.patient.lastName,
      age: raw.patient.age,
      gender: raw.patient.gender,
      bloodGroup: raw.patient.bloodGroup,
      phone: raw.patient.phone,
      allergies: raw.patient.allergies,
      chronicConditions: raw.patient.chronicConditions,
    },
    doctor: {
      id: raw.doctor.id,
      firstName: raw.doctor.firstName,
      lastName: raw.doctor.lastName,
      role: raw.doctor.role,
      doctorProfile: raw.doctor.doctorProfile,
    },
    finalizedAt: raw.finalizedAt?.toISOString() ?? null,
    createdAt: raw.createdAt.toISOString(),
    updatedAt: raw.updatedAt.toISOString(),
  };
}

// ── Item create data builder ──────────────────────────────────────────────────

function buildItemCreateData(
  items: CreatePrescriptionDto['items'],
): Array<{
  medicineId: string | null;
  medicineName: string;
  genericName: string | null;
  strength: string | null;
  medicineType: string;
  route: string;
  dosageNotation: string;
  morningDose: number;
  afternoonDose: number;
  nightDose: number;
  timing: string;
  durationDays: number | null;
  durationLabel: string | null;
  quantity: number | null;
  instructions: string | null;
  sortOrder: number;
}> {
  return (items ?? []).map((item, idx) => ({
    medicineId: item.medicineId ?? null,
    medicineName: item.medicineName,
    genericName: item.genericName ?? null,
    strength: item.strength ?? null,
    medicineType: item.medicineType ?? 'TABLET',
    route: item.route ?? 'ORAL',
    dosageNotation: item.dosageNotation,
    morningDose: item.morningDose,
    afternoonDose: item.afternoonDose,
    nightDose: item.nightDose,
    timing: item.timing,
    durationDays: item.durationDays ?? null,
    durationLabel: item.durationLabel ?? null,
    quantity: item.quantity ?? null,
    instructions: item.instructions ?? null,
    sortOrder: item.sortOrder ?? idx,
  }));
}

// ── Service ───────────────────────────────────────────────────────────────────

@Injectable()
export class PrescriptionsService {
  private readonly logger = new Logger(PrescriptionsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly medicinesService: MedicinesService,
  ) {}

  // ── Prescription number generation ─────────────────────────────────────────

  private async generatePrescriptionNumber(clinicId: string): Promise<string> {
    const year = new Date().getFullYear();
    const prefix = `RX-${year}-`;

    const result = await this.prisma.$queryRaw<Array<{ max_num: bigint | null }>>`
      SELECT MAX(
        CAST(SPLIT_PART(prescription_number, '-', 3) AS INTEGER)
      ) AS max_num
      FROM prescriptions
      WHERE clinic_id = ${clinicId}
        AND prescription_number LIKE ${prefix + '%'}
        AND deleted_at IS NULL
    `;

    const currentMax =
      result[0]?.max_num != null ? Number(result[0].max_num) : 0;

    return `${prefix}${String(currentMax + 1).padStart(4, '0')}`;
  }

  // ── Create DRAFT ────────────────────────────────────────────────────────────

  async create(
    clinicId: string,
    doctorId: string,
    dto: CreatePrescriptionDto,
  ): Promise<PrescriptionResponse> {
    const patient = await this.prisma.patient.findFirst({
      where: { id: dto.patientId, clinicId, deletedAt: null },
      select: { id: true },
    });
    if (!patient) {
      throw new NotFoundException(`Patient ${dto.patientId} not found`);
    }

    // Idempotency: if appointment already has a prescription, return it
    if (dto.appointmentId) {
      const appt = await this.prisma.appointment.findFirst({
        where: { id: dto.appointmentId, clinicId, deletedAt: null },
        select: {
          id: true,
          prescription: { select: { id: true } },
        },
      });
      if (!appt) {
        throw new NotFoundException(
          `Appointment ${dto.appointmentId} not found`,
        );
      }
      if (appt.prescription) {
        return this.getById(appt.prescription.id, clinicId, doctorId);
      }
    }

    const prescriptionNumber =
      await this.generatePrescriptionNumber(clinicId);

    const itemsData = buildItemCreateData(dto.items);

    const prescription = await this.prisma.prescription.create({
      data: {
        clinicId,
        patientId: dto.patientId,
        doctorId,
        appointmentId: dto.appointmentId ?? null,
        prescriptionNumber,
        status: PrescriptionStatus.DRAFT,
        diagnosis: dto.diagnosis ?? [],
        complaints: dto.complaints ?? null,
        advice: dto.advice ?? null,
        examinationFindings: dto.examinationFindings ?? null,
        notes: dto.notes ?? null,
        followUpDate: dto.followUpDate ? new Date(dto.followUpDate) : null,
        followUpNotes: dto.followUpNotes ?? null,
        items: { create: itemsData },
      },
      select: PRESCRIPTION_SELECT,
    });

    this.recordRecentUsesAsync(
      doctorId,
      itemsData.filter((i) => i.medicineId).map((i) => i.medicineId!),
    );

    return mapPrescription(prescription as unknown as RawPrescription);
  }

  // ── Get by ID ───────────────────────────────────────────────────────────────

  async getById(
    id: string,
    clinicId: string,
    doctorId: string,
  ): Promise<PrescriptionResponse> {
    const prescription = await this.prisma.prescription.findFirst({
      where: { id, clinicId, deletedAt: null },
      select: PRESCRIPTION_SELECT,
    });

    if (!prescription) {
      throw new NotFoundException(`Prescription ${id} not found`);
    }

    // Doctors may only see their own prescriptions; clinic admins see all.
    // This is enforced upstream via role guard — keep assertion light here.
    return mapPrescription(prescription as unknown as RawPrescription);
  }

  // ── Get or create draft for a patient / appointment ─────────────────────────

  async getOrCreateDraft(
    clinicId: string,
    doctorId: string,
    patientId: string,
    appointmentId?: string,
  ): Promise<PrescriptionResponse> {
    const existing = await this.prisma.prescription.findFirst({
      where: {
        clinicId,
        patientId,
        doctorId,
        status: PrescriptionStatus.DRAFT,
        deletedAt: null,
        ...(appointmentId ? { appointmentId } : {}),
      },
      orderBy: { createdAt: 'desc' },
      select: { id: true },
    });

    if (existing) {
      return this.getById(existing.id, clinicId, doctorId);
    }

    return this.create(clinicId, doctorId, {
      patientId,
      appointmentId,
      items: [],
    });
  }

  // ── Autosave / Update (DRAFT only) ─────────────────────────────────────────

  async update(
    id: string,
    clinicId: string,
    doctorId: string,
    dto: UpdatePrescriptionDto,
  ): Promise<PrescriptionResponse> {
    const existing = await this.prisma.prescription.findFirst({
      where: { id, clinicId, deletedAt: null },
      select: { id: true, status: true, doctorId: true },
    });

    if (!existing) {
      throw new NotFoundException(`Prescription ${id} not found`);
    }
    if (existing.doctorId !== doctorId) {
      throw new ForbiddenException('Not your prescription');
    }
    if (existing.status === PrescriptionStatus.FINAL) {
      throw new BadRequestException('Cannot modify a finalized prescription');
    }
    if (existing.status === PrescriptionStatus.CANCELLED) {
      throw new BadRequestException('Cannot modify a cancelled prescription');
    }

    const itemsProvided = dto.items !== undefined;

    await this.prisma.$transaction(async (tx) => {
      await tx.prescription.update({
        where: { id },
        data: {
          ...(dto.diagnosis !== undefined && { diagnosis: dto.diagnosis }),
          ...(dto.complaints !== undefined && { complaints: dto.complaints }),
          ...(dto.advice !== undefined && { advice: dto.advice }),
          ...(dto.examinationFindings !== undefined && {
            examinationFindings: dto.examinationFindings,
          }),
          ...(dto.notes !== undefined && { notes: dto.notes }),
          ...(dto.followUpDate !== undefined && {
            followUpDate: dto.followUpDate
              ? new Date(dto.followUpDate)
              : null,
          }),
          ...(dto.followUpNotes !== undefined && {
            followUpNotes: dto.followUpNotes,
          }),
        },
      });

      if (itemsProvided && dto.items !== undefined) {
        await tx.prescriptionItem.deleteMany({ where: { prescriptionId: id } });

        if (dto.items.length > 0) {
          const itemsData = buildItemCreateData(dto.items);
          await tx.prescriptionItem.createMany({
            data: itemsData.map((d) => ({ ...d, prescriptionId: id })),
          });
        }
      }
    });

    if (itemsProvided && dto.items && dto.items.length > 0) {
      this.recordRecentUsesAsync(
        doctorId,
        dto.items
          .filter((i) => i.medicineId)
          .map((i) => i.medicineId!),
      );
    }

    return this.getById(id, clinicId, doctorId);
  }

  // ── Finalize ────────────────────────────────────────────────────────────────

  async finalize(
    id: string,
    clinicId: string,
    doctorId: string,
  ): Promise<PrescriptionResponse> {
    const existing = await this.prisma.prescription.findFirst({
      where: { id, clinicId, deletedAt: null },
      select: {
        id: true,
        status: true,
        doctorId: true,
        items: { select: { id: true } },
      },
    });

    if (!existing) {
      throw new NotFoundException(`Prescription ${id} not found`);
    }
    if (existing.doctorId !== doctorId) {
      throw new ForbiddenException('Not your prescription');
    }
    // Idempotent: already final → return it
    if (existing.status === PrescriptionStatus.FINAL) {
      return this.getById(id, clinicId, doctorId);
    }
    if (existing.status === PrescriptionStatus.CANCELLED) {
      throw new BadRequestException('Cannot finalize a cancelled prescription');
    }
    if (existing.items.length === 0) {
      throw new BadRequestException(
        'Prescription must have at least one medicine before finalizing',
      );
    }

    await this.prisma.prescription.update({
      where: { id },
      data: {
        status: PrescriptionStatus.FINAL,
        finalizedAt: new Date(),
      },
    });

    return this.getById(id, clinicId, doctorId);
  }

  // ── Cancel ──────────────────────────────────────────────────────────────────

  async cancel(
    id: string,
    clinicId: string,
    doctorId: string,
  ): Promise<PrescriptionResponse> {
    const existing = await this.prisma.prescription.findFirst({
      where: { id, clinicId, deletedAt: null },
      select: { id: true, status: true, doctorId: true },
    });

    if (!existing) {
      throw new NotFoundException(`Prescription ${id} not found`);
    }
    if (existing.doctorId !== doctorId) {
      throw new ForbiddenException('Not your prescription');
    }
    // Idempotent
    if (existing.status === PrescriptionStatus.CANCELLED) {
      return this.getById(id, clinicId, doctorId);
    }

    await this.prisma.prescription.update({
      where: { id },
      data: { status: PrescriptionStatus.CANCELLED },
    });

    return this.getById(id, clinicId, doctorId);
  }

  // ── History ─────────────────────────────────────────────────────────────────

  async getHistory(
    patientId: string,
    clinicId: string,
    limit = 20,
    offset = 0,
  ): Promise<PrescriptionHistoryResponse> {
    const safeLimit = Math.min(Number(limit) || 20, 100);
    const safeOffset = Math.max(Number(offset) || 0, 0);

    const [rows, total] = await Promise.all([
      this.prisma.prescription.findMany({
        where: { patientId, clinicId, deletedAt: null },
        orderBy: { createdAt: 'desc' },
        take: safeLimit,
        skip: safeOffset,
        select: {
          id: true,
          prescriptionNumber: true,
          status: true,
          diagnosis: true,
          createdAt: true,
          followUpDate: true,
          _count: { select: { items: true } },
        },
      }),
      this.prisma.prescription.count({
        where: { patientId, clinicId, deletedAt: null },
      }),
    ]);

    return {
      entries: rows.map((r) => ({
        id: r.id,
        rxNum: r.prescriptionNumber,
        date: r.createdAt.toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
        status: r.status,
        diagnosis: r.diagnosis,
        medicines: r._count.items,
        followUpDate: r.followUpDate?.toISOString().split('T')[0] ?? null,
      })),
      total,
      patientId,
    };
  }

  // ── Private helpers ─────────────────────────────────────────────────────────

  private recordRecentUsesAsync(
    doctorId: string,
    medicineIds: string[],
  ): void {
    if (medicineIds.length === 0) return;
    Promise.all(
      medicineIds.map((id) =>
        this.medicinesService.recordRecentUse(doctorId, id),
      ),
    ).catch((err: unknown) =>
      this.logger.warn('recordRecentUse failed', err),
    );
  }
}
