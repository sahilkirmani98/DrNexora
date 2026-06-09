// src/medicines/medicines.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type {
  MedicineResponse,
  DosagePresetResponse,
  ToggleFavoriteResponse,
  MedicineSearchResponse,
} from './dto/medicine-response.dto';
import type { SearchMedicineDto } from './dto/search-medicine.dto';
import { Decimal } from '@prisma/client/runtime/library';

// ── Shared Prisma select shape ─────────────────────────────────────────────
const MEDICINE_SELECT = {
  id: true,
  name: true,
  genericName: true,
  brandName: true,
  strength: true,
  type: true,
  route: true,
  composition: true,
  category: { select: { colorHex: true } },
} as const;

function toDecimalNumber(v: Decimal | number): number {
  return typeof v === 'number' ? v : parseFloat(v.toString());
}

function mapMedicine(
  raw: {
    id: string;
    name: string;
    genericName: string | null;
    brandName: string | null;
    strength: string | null;
    type: string;
    route: string;
    composition: string | null;
    category: { colorHex: string } | null;
  },
  isFavorite: boolean,
  useCount: number,
): MedicineResponse {
  return {
    id: raw.id,
    name: raw.name,
    genericName: raw.genericName,
    brandName: raw.brandName,
    strength: raw.strength,
    type: raw.type as MedicineResponse['type'],
    route: raw.route as MedicineResponse['route'],
    composition: raw.composition,
    categoryColor: raw.category?.colorHex ?? '#64748B',
    isFavorite,
    useCount,
  };
}

@Injectable()
export class MedicinesService {
  constructor(private readonly prisma: PrismaService) {}

  // ── Favorites ──────────────────────────────────────────────────────────────
  async getFavorites(doctorId: string): Promise<MedicineResponse[]> {
    const rows = await this.prisma.doctorFavoriteMedicine.findMany({
      where: { doctorId },
      orderBy: { sortOrder: 'asc' },
      select: {
        medicineId: true,
        medicine: { select: MEDICINE_SELECT },
      },
    });

    if (rows.length === 0) return [];

    const medicineIds = rows.map((r) => r.medicineId);
    const recentMap = await this.getRecentUseCounts(doctorId, medicineIds);

    return rows.map((r) =>
      mapMedicine(r.medicine, true, recentMap.get(r.medicineId) ?? 0),
    );
  }

  // ── Recents ────────────────────────────────────────────────────────────────
  async getRecents(doctorId: string, limit = 20): Promise<MedicineResponse[]> {
    const rows = await this.prisma.doctorRecentMedicine.findMany({
      where: { doctorId },
      orderBy: { usedAt: 'desc' },
      take: limit,
      select: {
        medicineId: true,
        useCount: true,
        medicine: { select: MEDICINE_SELECT },
      },
    });

    if (rows.length === 0) return [];

    const favoriteSet = await this.getFavoriteSet(doctorId, rows.map((r) => r.medicineId));

    return rows.map((r) =>
      mapMedicine(r.medicine, favoriteSet.has(r.medicineId), r.useCount),
    );
  }

  // ── Search ─────────────────────────────────────────────────────────────────
  async search(clinicId: string, doctorId: string, dto: SearchMedicineDto): Promise<MedicineSearchResponse> {
    const { q, limit = 30, offset = 0 } = dto;

    if (!q || q.trim().length < 1) {
      return this.getAll(clinicId, doctorId, limit, offset);
    }

    const query = q.trim();

    const [medicines, total] = await Promise.all([
      this.prisma.medicine.findMany({
        where: {
          AND: [
            {
              OR: [
                { clinicId },
                { isGlobal: true },
              ],
            },
            { isActive: true },
            { deletedAt: null },
            {
              OR: [
                { name: { contains: query, mode: 'insensitive' } },
                { genericName: { contains: query, mode: 'insensitive' } },
                { brandName: { contains: query, mode: 'insensitive' } },
                { searchTokens: { contains: query.toLowerCase() } },
              ],
            },
          ],
        },
        select: MEDICINE_SELECT,
        orderBy: [
          // Exact name match first, then others
          { name: 'asc' },
        ],
        take: limit,
        skip: offset,
      }),
      this.prisma.medicine.count({
        where: {
          AND: [
            { OR: [{ clinicId }, { isGlobal: true }] },
            { isActive: true },
            { deletedAt: null },
            {
              OR: [
                { name: { contains: query, mode: 'insensitive' } },
                { genericName: { contains: query, mode: 'insensitive' } },
                { brandName: { contains: query, mode: 'insensitive' } },
                { searchTokens: { contains: query.toLowerCase() } },
              ],
            },
          ],
        },
      }),
    ]);

    if (medicines.length === 0) {
      return { medicines: [], total: 0, query };
    }

    const ids = medicines.map((m) => m.id);
    const [favoriteSet, recentMap] = await Promise.all([
      this.getFavoriteSet(doctorId, ids),
      this.getRecentUseCounts(doctorId, ids),
    ]);

    return {
      medicines: medicines.map((m) =>
        mapMedicine(m, favoriteSet.has(m.id), recentMap.get(m.id) ?? 0),
      ),
      total,
      query,
    };
  }

  // ── All medicines for clinic ───────────────────────────────────────────────
  async getAll(clinicId: string, doctorId: string, limit = 50, offset = 0): Promise<MedicineSearchResponse> {
    const [medicines, total] = await Promise.all([
      this.prisma.medicine.findMany({
        where: {
          OR: [{ clinicId }, { isGlobal: true }],
          isActive: true,
          deletedAt: null,
        },
        select: MEDICINE_SELECT,
        orderBy: { name: 'asc' },
        take: limit,
        skip: offset,
      }),
      this.prisma.medicine.count({
        where: {
          OR: [{ clinicId }, { isGlobal: true }],
          isActive: true,
          deletedAt: null,
        },
      }),
    ]);

    if (medicines.length === 0) {
      return { medicines: [], total: 0, query: '' };
    }

    const ids = medicines.map((m) => m.id);
    const [favoriteSet, recentMap] = await Promise.all([
      this.getFavoriteSet(doctorId, ids),
      this.getRecentUseCounts(doctorId, ids),
    ]);

    return {
      medicines: medicines.map((m) =>
        mapMedicine(m, favoriteSet.has(m.id), recentMap.get(m.id) ?? 0),
      ),
      total,
      query: '',
    };
  }

  // ── Get by ID ──────────────────────────────────────────────────────────────
  async getById(id: string, doctorId: string): Promise<MedicineResponse> {
    const medicine = await this.prisma.medicine.findFirst({
      where: { id, isActive: true, deletedAt: null },
      select: MEDICINE_SELECT,
    });

    if (!medicine) throw new NotFoundException(`Medicine ${id} not found`);

    const [favoriteSet, recentMap] = await Promise.all([
      this.getFavoriteSet(doctorId, [id]),
      this.getRecentUseCounts(doctorId, [id]),
    ]);

    return mapMedicine(medicine, favoriteSet.has(id), recentMap.get(id) ?? 0);
  }

  // ── Toggle Favorite ────────────────────────────────────────────────────────
  async toggleFavorite(doctorId: string, medicineId: string): Promise<ToggleFavoriteResponse> {
    const medicine = await this.prisma.medicine.findFirst({
      where: { id: medicineId, isActive: true, deletedAt: null },
      select: { id: true },
    });

    if (!medicine) throw new NotFoundException(`Medicine ${medicineId} not found`);

    const existing = await this.prisma.doctorFavoriteMedicine.findUnique({
      where: { doctorId_medicineId: { doctorId, medicineId } },
    });

    if (existing) {
      await this.prisma.doctorFavoriteMedicine.delete({
        where: { doctorId_medicineId: { doctorId, medicineId } },
      });
      return { medicineId, isFavorite: false };
    }

    // Get next sort order
    const maxOrder = await this.prisma.doctorFavoriteMedicine.aggregate({
      where: { doctorId },
      _max: { sortOrder: true },
    });

    await this.prisma.doctorFavoriteMedicine.create({
      data: {
        doctorId,
        medicineId,
        sortOrder: (maxOrder._max.sortOrder ?? -1) + 1,
      },
    });

    return { medicineId, isFavorite: true };
  }

  // ── Record recent use (called from prescriptions service) ──────────────────
  async recordRecentUse(doctorId: string, medicineId: string): Promise<void> {
    await this.prisma.doctorRecentMedicine.upsert({
      where: { doctorId_medicineId: { doctorId, medicineId } },
      create: { doctorId, medicineId, useCount: 1, usedAt: new Date() },
      update: { useCount: { increment: 1 }, usedAt: new Date() },
    });

    // Trim to last 30
    const all = await this.prisma.doctorRecentMedicine.findMany({
      where: { doctorId },
      orderBy: { usedAt: 'desc' },
      select: { id: true },
    });

    if (all.length > 30) {
      const toDelete = all.slice(30).map((r) => r.id);
      await this.prisma.doctorRecentMedicine.deleteMany({
        where: { id: { in: toDelete } },
      });
    }
  }

  // ── Dosage Presets ─────────────────────────────────────────────────────────
  async getDosagePresets(clinicId: string, doctorId: string): Promise<DosagePresetResponse[]> {
    const presets = await this.prisma.dosagePreset.findMany({
      where: {
        OR: [
          { clinicId, doctorId: null },
          { doctorId },
          { clinicId, isDefault: true },
        ],
        medicineId: null, // General presets only (not medicine-specific)
      },
      orderBy: { sortOrder: 'asc' },
    });

    return presets.map((p) => ({
      id: p.id,
      label: p.label,
      morningDose: toDecimalNumber(p.morningDose),
      afternoonDose: toDecimalNumber(p.afternoonDose),
      nightDose: toDecimalNumber(p.nightDose),
      dosageNotation: p.dosageNotation,
      timing: p.timing,
      durationOptions: p.durationOptions,
      defaultDuration: p.defaultDuration,
    }));
  }

  // ── Private helpers ────────────────────────────────────────────────────────
  private async getFavoriteSet(doctorId: string, medicineIds: string[]): Promise<Set<string>> {
    const rows = await this.prisma.doctorFavoriteMedicine.findMany({
      where: { doctorId, medicineId: { in: medicineIds } },
      select: { medicineId: true },
    });
    return new Set(rows.map((r) => r.medicineId));
  }

  private async getRecentUseCounts(
    doctorId: string,
    medicineIds: string[],
  ): Promise<Map<string, number>> {
    const rows = await this.prisma.doctorRecentMedicine.findMany({
      where: { doctorId, medicineId: { in: medicineIds } },
      select: { medicineId: true, useCount: true },
    });
    return new Map(rows.map((r) => [r.medicineId, r.useCount]));
  }
}
