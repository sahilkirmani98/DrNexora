// src/users/users.service.ts
import {
  Injectable, NotFoundException, ConflictException, Logger, BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import type { CreateUserDto } from './dto/create-user.dto';
import type { UpdateUserDto } from './dto/update-user.dto';

const SAFE_USER_SELECT = {
  id: true, clinicId: true, email: true, phone: true, role: true,
  firstName: true, lastName: true, isActive: true, isEmailVerified: true,
  lastLoginAt: true, createdAt: true, deletedAt: true,
  doctorProfile: true,
};

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(private readonly prisma: PrismaService) {}

  async create(clinicId: string, dto: CreateUserDto) {
    if (dto.role === UserRole.SUPER_ADMIN) {
      throw new BadRequestException('Cannot create SUPER_ADMIN via this endpoint');
    }

    const exists = await this.prisma.user.findUnique({
      where: { email: dto.email }, select: { id: true },
    });
    if (exists) throw new ConflictException(`Email "${dto.email}" is already registered`);

    const passwordHash = await bcrypt.hash(dto.password, 12);

    const user = await this.prisma.user.create({
      data: {
        clinicId,
        email: dto.email,
        passwordHash,
        role: dto.role,
        firstName: dto.firstName,
        lastName: dto.lastName,
        phone: dto.phone ?? null,
        isActive: true,
        ...(dto.role === UserRole.DOCTOR && dto.registrationNumber ? {
          doctorProfile: {
            create: {
              registrationNumber: dto.registrationNumber,
              specialization: dto.specialization ?? null,
              qualifications: dto.qualifications ?? [],
            },
          },
        } : {}),
      },
      select: SAFE_USER_SELECT,
    });

    this.logger.log(`User created: ${user.email} (${user.role}) in clinic ${clinicId}`);
    return user;
  }

  async findAll(clinicId: string) {
    return this.prisma.user.findMany({
      where: { clinicId, deletedAt: null },
      orderBy: [{ role: 'asc' }, { firstName: 'asc' }],
      select: SAFE_USER_SELECT,
    });
  }

  async findById(id: string, clinicId: string) {
    const user = await this.prisma.user.findFirst({
      where: { id, clinicId, deletedAt: null },
      select: SAFE_USER_SELECT,
    });
    if (!user) throw new NotFoundException(`User ${id} not found`);
    return user;
  }

  async update(id: string, clinicId: string, dto: UpdateUserDto) {
    await this.findById(id, clinicId);

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id },
        data: {
          ...(dto.firstName !== undefined && { firstName: dto.firstName }),
          ...(dto.lastName !== undefined && { lastName: dto.lastName }),
          ...(dto.phone !== undefined && { phone: dto.phone }),
          ...(dto.isActive !== undefined && { isActive: dto.isActive }),
        },
      });

      if (dto.registrationNumber !== undefined || dto.specialization !== undefined || dto.qualifications !== undefined) {
        await tx.doctorProfile.updateMany({
          where: { doctorId: id },
          data: {
            ...(dto.registrationNumber !== undefined && { registrationNumber: dto.registrationNumber }),
            ...(dto.specialization !== undefined && { specialization: dto.specialization }),
            ...(dto.qualifications !== undefined && { qualifications: dto.qualifications }),
          },
        });
      }
    });

    return this.findById(id, clinicId);
  }

  async deactivate(id: string, clinicId: string) {
    await this.findById(id, clinicId);
    await this.prisma.user.update({ where: { id }, data: { isActive: false } });
    return { success: true, id };
  }
}
