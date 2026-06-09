// src/queue/queue.service.ts
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { QueueStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { AddToQueueDto } from './dto/queue.dto';

@Injectable()
export class QueueService {
  constructor(private readonly prisma: PrismaService) {}

  /** Returns today's queue for the clinic (all non-done entries + recent done) */
  async getTodayQueue(clinicId: string) {
    const dayStart = new Date();
    dayStart.setHours(0, 0, 0, 0);

    const entries = await this.prisma.queueEntry.findMany({
      where: {
        clinicId,
        createdAt: { gte: dayStart },
      },
      include: {
        patient: {
          select: { id: true, uhid: true, firstName: true, lastName: true, phone: true, age: true, gender: true },
        },
      },
      orderBy: { token: 'asc' },
    });

    return { data: entries, count: entries.length };
  }

  /** Adds a patient to today's walk-in queue and assigns the next token */
  async addToQueue(clinicId: string, dto: AddToQueueDto) {
    const dayStart = new Date();
    dayStart.setHours(0, 0, 0, 0);

    // Prevent duplicate same-day entries for the same patient
    const existing = await this.prisma.queueEntry.findFirst({
      where: {
        clinicId,
        patientId: dto.patientId,
        createdAt: { gte: dayStart },
        status:    { notIn: ['DONE', 'SKIPPED'] },
      },
    });
    if (existing) {
      throw new BadRequestException(
        `Patient already in today's queue (token #${existing.token})`,
      );
    }

    // Next token = max token today + 1
    const maxEntry = await this.prisma.queueEntry.findFirst({
      where:   { clinicId, createdAt: { gte: dayStart } },
      orderBy: { token: 'desc' },
    });
    const nextToken = (maxEntry?.token ?? 0) + 1;

    const entry = await this.prisma.queueEntry.create({
      data: {
        clinicId,
        patientId: dto.patientId,
        doctorId:  dto.doctorId,
        token:     nextToken,
        notes:     dto.notes,
      },
      include: {
        patient: {
          select: { id: true, uhid: true, firstName: true, lastName: true, phone: true },
        },
      },
    });

    return entry;
  }

  /** Calls the next WAITING patient (or a specific entry) */
  async callNext(clinicId: string, entryId?: string) {
    let entry;

    if (entryId) {
      entry = await this.prisma.queueEntry.findFirst({
        where: { id: entryId, clinicId },
      });
      if (!entry) throw new NotFoundException('Queue entry not found');
      if (entry.status === 'DONE' || entry.status === 'SKIPPED') {
        throw new BadRequestException('Entry is already completed');
      }
    } else {
      entry = await this.prisma.queueEntry.findFirst({
        where:   { clinicId, status: 'WAITING' },
        orderBy: { token: 'asc' },
      });
      if (!entry) throw new NotFoundException('No waiting patients in queue');
    }

    const updated = await this.prisma.queueEntry.update({
      where: { id: entry.id },
      data:  { status: 'CALLED', calledAt: new Date() },
      include: {
        patient: {
          select: { id: true, uhid: true, firstName: true, lastName: true },
        },
      },
    });

    return updated;
  }

  /** Updates queue entry status (IN_PROGRESS, DONE, SKIPPED) */
  async updateStatus(clinicId: string, entryId: string, status: QueueStatus) {
    const entry = await this.prisma.queueEntry.findFirst({
      where: { id: entryId, clinicId },
    });
    if (!entry) throw new NotFoundException('Queue entry not found');

    const data: Record<string, unknown> = { status };
    if (status === 'IN_PROGRESS') data['startedAt']   = new Date();
    if (status === 'DONE')        data['completedAt'] = new Date();

    return this.prisma.queueEntry.update({ where: { id: entryId }, data });
  }

  /** Removes a patient from today's queue (only if WAITING) */
  async remove(clinicId: string, entryId: string) {
    const entry = await this.prisma.queueEntry.findFirst({
      where: { id: entryId, clinicId },
    });
    if (!entry) throw new NotFoundException('Queue entry not found');
    if (entry.status !== 'WAITING') {
      throw new ForbiddenException('Can only remove waiting entries');
    }
    await this.prisma.queueEntry.delete({ where: { id: entryId } });
    return { success: true };
  }

  /** Summary stats for today's queue */
  async getStats(clinicId: string) {
    const dayStart = new Date();
    dayStart.setHours(0, 0, 0, 0);

    const counts = await this.prisma.queueEntry.groupBy({
      by:     ['status'],
      where:  { clinicId, createdAt: { gte: dayStart } },
      _count: { _all: true },
    });

    const result: Record<string, number> = {
      WAITING:     0,
      CALLED:      0,
      IN_PROGRESS: 0,
      DONE:        0,
      SKIPPED:     0,
    };
    counts.forEach(c => { result[c.status] = c._count._all; });

    return result;
  }
}
