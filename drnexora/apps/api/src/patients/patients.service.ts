// src/patients/patients.service.ts
import {
  Injectable, NotFoundException, ConflictException, Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { CreatePatientDto } from './dto/create-patient.dto';
import type { UpdatePatientDto } from './dto/update-patient.dto';
import type { SearchPatientsDto } from './dto/search-patients.dto';

function generateUhid(clinicId: string): string {
  const year = new Date().getFullYear();
  const rand = Math.floor(Math.random() * 900000) + 100000;
  return `${clinicId.slice(-4).toUpperCase()}-${year}-${rand}`;
}

@Injectable()
export class PatientsService {
  private readonly logger = new Logger(PatientsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async create(clinicId: string, dto: CreatePatientDto) {
    // Generate unique UHID
    let uhid = generateUhid(clinicId);
    let attempts = 0;
    while (attempts < 5) {
      const exists = await this.prisma.patient.findUnique({
        where: { clinicId_uhid: { clinicId, uhid } },
        select: { id: true },
      });
      if (!exists) break;
      uhid = generateUhid(clinicId);
      attempts++;
    }

    const patient = await this.prisma.patient.create({
      data: {
        clinicId,
        uhid,
        firstName: dto.firstName,
        lastName: dto.lastName,
        gender: dto.gender,
        bloodGroup: dto.bloodGroup,
        age: dto.age ?? null,
        ageUnit: dto.ageUnit ?? 'years',
        phone: dto.phone ?? null,
        email: dto.email ?? null,
        allergies: dto.allergies ?? [],
        chronicConditions: dto.chronicConditions ?? [],
        currentMedications: dto.currentMedications ?? [],
      },
    });

    this.logger.log(`Patient created: ${patient.uhid} in clinic ${clinicId}`);
    return patient;
  }

  async findAll(clinicId: string, dto: SearchPatientsDto) {
    const limit = Math.min(dto.limit ?? 20, 100);
    const offset = dto.offset ?? 0;
    const q = dto.q?.trim();

    const where = {
      clinicId,
      deletedAt: null,
      ...(q && {
        OR: [
          { firstName: { contains: q, mode: 'insensitive' as const } },
          { lastName: { contains: q, mode: 'insensitive' as const } },
          { phone: { contains: q } },
          { uhid: { contains: q, mode: 'insensitive' as const } },
        ],
      }),
    };

    const [patients, total] = await Promise.all([
      this.prisma.patient.findMany({
        where,
        skip: offset,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true, uhid: true, firstName: true, lastName: true,
          age: true, gender: true, bloodGroup: true, phone: true,
          chronicConditions: true, allergies: true, createdAt: true,
        },
      }),
      this.prisma.patient.count({ where }),
    ]);

    return { patients, total, limit, offset, query: q ?? '' };
  }

  async findById(id: string, clinicId: string) {
    const patient = await this.prisma.patient.findFirst({
      where: { id, clinicId, deletedAt: null },
    });
    if (!patient) throw new NotFoundException(`Patient ${id} not found`);
    return patient;
  }

  async update(id: string, clinicId: string, dto: UpdatePatientDto) {
    await this.findById(id, clinicId);
    return this.prisma.patient.update({
      where: { id },
      data: {
        ...(dto.firstName !== undefined && { firstName: dto.firstName }),
        ...(dto.lastName !== undefined && { lastName: dto.lastName }),
        ...(dto.gender !== undefined && { gender: dto.gender }),
        ...(dto.bloodGroup !== undefined && { bloodGroup: dto.bloodGroup }),
        ...(dto.age !== undefined && { age: dto.age }),
        ...(dto.ageUnit !== undefined && { ageUnit: dto.ageUnit }),
        ...(dto.phone !== undefined && { phone: dto.phone }),
        ...(dto.email !== undefined && { email: dto.email }),
        ...(dto.allergies !== undefined && { allergies: dto.allergies }),
        ...(dto.chronicConditions !== undefined && { chronicConditions: dto.chronicConditions }),
        ...(dto.currentMedications !== undefined && { currentMedications: dto.currentMedications }),
      },
    });
  }

  async softDelete(id: string, clinicId: string) {
    await this.findById(id, clinicId);
    await this.prisma.patient.update({ where: { id }, data: { deletedAt: new Date() } });
    return { success: true, id };
  }
}
