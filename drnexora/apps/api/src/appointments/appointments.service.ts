// src/appointments/appointments.service.ts
import {
  Injectable, NotFoundException, BadRequestException, Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AppointmentStatus } from '@prisma/client';
import type { CreateAppointmentDto } from './dto/create-appointment.dto';
import type { UpdateAppointmentDto } from './dto/update-appointment.dto';

const APPT_SELECT = {
  id: true, clinicId: true, patientId: true, doctorId: true,
  scheduledAt: true, status: true, notes: true,
  createdAt: true, updatedAt: true,
  patient: { select: { id: true, uhid: true, firstName: true, lastName: true, phone: true } },
  doctor: { select: { id: true, firstName: true, lastName: true, role: true } },
} as const;

@Injectable()
export class AppointmentsService {
  private readonly logger = new Logger(AppointmentsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async create(clinicId: string, dto: CreateAppointmentDto) {
    // Validate patient and doctor belong to clinic
    const [patient, doctor] = await Promise.all([
      this.prisma.patient.findFirst({
        where: { id: dto.patientId, clinicId, deletedAt: null }, select: { id: true },
      }),
      this.prisma.user.findFirst({
        where: { id: dto.doctorId, clinicId, deletedAt: null }, select: { id: true, role: true },
      }),
    ]);

    if (!patient) throw new NotFoundException(`Patient ${dto.patientId} not found`);
    if (!doctor) throw new NotFoundException(`Doctor ${dto.doctorId} not found`);

    const appointment = await this.prisma.appointment.create({
      data: {
        clinicId,
        patientId: dto.patientId,
        doctorId: dto.doctorId,
        scheduledAt: new Date(dto.scheduledAt),
        status: AppointmentStatus.SCHEDULED,
        notes: dto.notes ?? null,
      },
      select: APPT_SELECT,
    });

    this.logger.log(`Appointment created for patient ${dto.patientId}`);
    return appointment;
  }

  async findAll(clinicId: string, doctorId?: string, date?: string) {
    const where: Record<string, unknown> = { clinicId, deletedAt: null };
    if (doctorId) where['doctorId'] = doctorId;
    if (date) {
      const d = new Date(date);
      const start = new Date(d); start.setHours(0, 0, 0, 0);
      const end = new Date(d); end.setHours(23, 59, 59, 999);
      where['scheduledAt'] = { gte: start, lte: end };
    }

    return this.prisma.appointment.findMany({
      where,
      orderBy: { scheduledAt: 'asc' },
      select: APPT_SELECT,
    });
  }

  async findById(id: string, clinicId: string) {
    const appt = await this.prisma.appointment.findFirst({
      where: { id, clinicId, deletedAt: null },
      select: APPT_SELECT,
    });
    if (!appt) throw new NotFoundException(`Appointment ${id} not found`);
    return appt;
  }

  async update(id: string, clinicId: string, dto: UpdateAppointmentDto) {
    const appt = await this.findById(id, clinicId);
    if (appt.status === AppointmentStatus.CANCELLED) {
      throw new BadRequestException('Cannot update a cancelled appointment');
    }

    return this.prisma.appointment.update({
      where: { id },
      data: {
        ...(dto.scheduledAt !== undefined && { scheduledAt: new Date(dto.scheduledAt) }),
        ...(dto.status !== undefined && { status: dto.status }),
        ...(dto.notes !== undefined && { notes: dto.notes }),
      },
      select: APPT_SELECT,
    });
  }

  async cancel(id: string, clinicId: string) {
    const appt = await this.findById(id, clinicId);
    if (appt.status === AppointmentStatus.CANCELLED) return appt;
    return this.prisma.appointment.update({
      where: { id },
      data: { status: AppointmentStatus.CANCELLED },
      select: APPT_SELECT,
    });
  }
}
