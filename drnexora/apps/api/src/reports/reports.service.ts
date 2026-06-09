// src/reports/reports.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Prescriptions per day for the last N days */
  async prescriptionsPerDay(clinicId: string, days = 30) {
    const since = new Date();
    since.setDate(since.getDate() - days);
    since.setHours(0, 0, 0, 0);

    // Use raw SQL for date-level grouping portably
    const rows: Array<{ day: Date; count: bigint }> =
      await this.prisma.$queryRaw`
        SELECT DATE_TRUNC('day', "createdAt") AS day,
               COUNT(*) AS count
        FROM   prescriptions
        WHERE  "clinicId" = ${clinicId}
          AND  "createdAt" >= ${since}
          AND  status = 'FINAL'
        GROUP  BY 1
        ORDER  BY 1 ASC
      `;

    return rows.map(r => ({
      day:   r.day.toISOString().split('T')[0],
      count: Number(r.count),
    }));
  }

  /** Prescriptions per doctor */
  async prescriptionsPerDoctor(clinicId: string, days = 30) {
    const since = new Date();
    since.setDate(since.getDate() - days);

    const rows: Array<{ doctorId: string; firstName: string; lastName: string; count: bigint }> =
      await this.prisma.$queryRaw`
        SELECT p."doctorId",
               u."firstName",
               u."lastName",
               COUNT(*) AS count
        FROM   prescriptions p
        JOIN   users u ON u.id = p."doctorId"
        WHERE  p."clinicId" = ${clinicId}
          AND  p."createdAt" >= ${since}
          AND  p.status = 'FINAL'
        GROUP  BY 1, 2, 3
        ORDER  BY 4 DESC
      `;

    return rows.map(r => ({
      doctorId: r.doctorId,
      name:     `${r.firstName} ${r.lastName}`,
      count:    Number(r.count),
    }));
  }

  /** Patient visit count (unique patients seen) */
  async patientVisitCount(clinicId: string, days = 30) {
    const since = new Date();
    since.setDate(since.getDate() - days);

    const [total, unique] = await Promise.all([
      this.prisma.prescription.count({
        where: { clinicId, status: 'FINAL', createdAt: { gte: since } },
      }),
      this.prisma.prescription
        .findMany({
          where:  { clinicId, status: 'FINAL', createdAt: { gte: since } },
          select: { patientId: true },
          distinct: ['patientId'],
        })
        .then(r => r.length),
    ]);

    return { totalVisits: total, uniquePatients: unique, days };
  }

  /** Top N most-prescribed medicines */
  async topMedicines(clinicId: string, limit = 10, days = 30) {
    const since = new Date();
    since.setDate(since.getDate() - days);

    const rows: Array<{ medicineId: string | null; medicineName: string; count: bigint }> =
      await this.prisma.$queryRaw`
        SELECT pi."medicineId",
               pi."medicineName",
               COUNT(*) AS count
        FROM   prescription_items pi
        JOIN   prescriptions p ON p.id = pi."prescriptionId"
        WHERE  p."clinicId" = ${clinicId}
          AND  p."createdAt" >= ${since}
          AND  p.status = 'FINAL'
        GROUP  BY 1, 2
        ORDER  BY 3 DESC
        LIMIT  ${limit}
      `;

    return rows.map((r, i) => ({
      rank:        i + 1,
      medicineId:  r.medicineId,
      name:        r.medicineName,
      count:       Number(r.count),
    }));
  }

  /** Combined dashboard summary */
  async summary(clinicId: string) {
    const [visitsToday, rxThisMonth, uniquePatients, activeQueue] = await Promise.all([
      // Visits today (FINAL prescriptions)
      this.prisma.prescription.count({
        where: {
          clinicId,
          status: 'FINAL',
          finalizedAt: { gte: (() => { const d = new Date(); d.setHours(0,0,0,0); return d; })() },
        },
      }),
      // Prescriptions this month
      this.prisma.prescription.count({
        where: {
          clinicId,
          status: 'FINAL',
          createdAt: { gte: (() => { const d = new Date(); d.setDate(1); d.setHours(0,0,0,0); return d; })() },
        },
      }),
      // Unique patients this month
      this.prisma.prescription
        .findMany({
          where: {
            clinicId,
            status: 'FINAL',
            createdAt: { gte: (() => { const d = new Date(); d.setDate(1); d.setHours(0,0,0,0); return d; })() },
          },
          select:   { patientId: true },
          distinct: ['patientId'],
        })
        .then(r => r.length),
      // Active queue (waiting + called + in_progress)
      this.prisma.queueEntry.count({
        where: {
          clinicId,
          status:    { in: ['WAITING', 'CALLED', 'IN_PROGRESS'] },
          createdAt: { gte: (() => { const d = new Date(); d.setHours(0,0,0,0); return d; })() },
        },
      }),
    ]);

    return { visitsToday, rxThisMonth, uniquePatients, activeQueue };
  }
}
