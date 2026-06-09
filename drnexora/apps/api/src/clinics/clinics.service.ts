// src/clinics/clinics.service.ts
import {
  Injectable,
  ConflictException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SubscriptionService } from '../subscription/subscription.service';
import { UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import type { CreateClinicDto } from './dto/create-clinic.dto';
import type { UpdateClinicDto } from './dto/update-clinic.dto';

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
}

@Injectable()
export class ClinicsService {
  private readonly logger = new Logger(ClinicsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly subscriptionService: SubscriptionService,
  ) {}

  async create(dto: CreateClinicDto) {
    const slug = dto.slug ?? slugify(dto.name);

    // Check uniqueness
    const [slugExists, emailExists] = await Promise.all([
      this.prisma.clinic.findUnique({ where: { slug }, select: { id: true } }),
      dto.adminEmail
        ? this.prisma.user.findUnique({ where: { email: dto.adminEmail }, select: { id: true } })
        : Promise.resolve(null),
    ]);

    if (slugExists) {
      throw new ConflictException(`Clinic slug "${slug}" is already taken`);
    }
    if (emailExists) {
      throw new ConflictException(`Email "${dto.adminEmail}" is already registered`);
    }

    const passwordHash = await bcrypt.hash(dto.adminPassword, 12);

    // Create clinic + admin user + subscription in a single transaction
    const clinic = await this.prisma.$transaction(async (tx) => {
      const newClinic = await tx.clinic.create({
        data: {
          name: dto.name,
          slug,
          registrationNumber: dto.registrationNumber ?? null,
          address: dto.address ?? null,
          city: dto.city ?? null,
          state: dto.state ?? null,
          pincode: dto.pincode ?? null,
          phone: dto.phone ?? null,
          email: dto.email ?? null,
          timezone: dto.timezone ?? 'Asia/Kolkata',
          isActive: true,
        },
      });

      await tx.user.create({
        data: {
          clinicId: newClinic.id,
          email: dto.adminEmail,
          passwordHash,
          role: UserRole.CLINIC_ADMIN,
          firstName: dto.adminFirstName,
          lastName: dto.adminLastName,
          isActive: true,
        },
      });

      return newClinic;
    });

    // Init 7-day trial (outside transaction is fine — idempotent)
    await this.subscriptionService.initTrial(clinic.id);

    this.logger.log(`Clinic created: ${clinic.name} (${clinic.id})`);
    return this.findById(clinic.id);
  }

  async findAll(page = 1, pageSize = 25) {
    const skip = (page - 1) * pageSize;
    const [clinics, total] = await Promise.all([
      this.prisma.clinic.findMany({
        where: { deletedAt: null },
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          slug: true,
          city: true,
          phone: true,
          email: true,
          isActive: true,
          plan: true,
          createdAt: true,
          subscription: {
            select: { status: true, trialEndDate: true, expiryDate: true },
          },
          _count: { select: { users: true, patients: true } },
        },
      }),
      this.prisma.clinic.count({ where: { deletedAt: null } }),
    ]);
    return { clinics, total, page, pageSize };
  }

  async findById(id: string) {
    const clinic = await this.prisma.clinic.findFirst({
      where: { id, deletedAt: null },
      include: {
        subscription: true,
        _count: { select: { users: true, patients: true, appointments: true } },
      },
    });
    if (!clinic) throw new NotFoundException(`Clinic ${id} not found`);
    return clinic;
  }

  async findBySlug(slug: string) {
    const clinic = await this.prisma.clinic.findFirst({
      where: { slug, deletedAt: null },
      include: { subscription: true },
    });
    if (!clinic) throw new NotFoundException(`Clinic "${slug}" not found`);
    return clinic;
  }

  async update(id: string, dto: UpdateClinicDto) {
    await this.findById(id); // 404 guard
    const updated = await this.prisma.clinic.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.registrationNumber !== undefined && { registrationNumber: dto.registrationNumber }),
        ...(dto.address !== undefined && { address: dto.address }),
        ...(dto.city !== undefined && { city: dto.city }),
        ...(dto.state !== undefined && { state: dto.state }),
        ...(dto.pincode !== undefined && { pincode: dto.pincode }),
        ...(dto.phone !== undefined && { phone: dto.phone }),
        ...(dto.email !== undefined && { email: dto.email }),
        ...(dto.timezone !== undefined && { timezone: dto.timezone }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
      },
    });
    return updated;
  }
}
