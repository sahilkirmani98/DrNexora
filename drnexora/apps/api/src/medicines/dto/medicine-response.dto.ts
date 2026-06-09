// src/medicines/dto/medicine-response.dto.ts
import type { MedicineType, MedicineRoute } from '@prisma/client';

export interface MedicineResponse {
  id: string;
  name: string;
  genericName: string | null;
  brandName: string | null;
  strength: string | null;
  type: MedicineType;
  route: MedicineRoute;
  composition: string | null;
  categoryColor: string;
  isFavorite: boolean;
  useCount: number;
}

export interface DosagePresetResponse {
  id: string;
  label: string;
  morningDose: number;
  afternoonDose: number;
  nightDose: number;
  dosageNotation: string;
  timing: string;
  durationOptions: number[];
  defaultDuration: number | null;
}

export interface ToggleFavoriteResponse {
  medicineId: string;
  isFavorite: boolean;
}

export interface MedicineSearchResponse {
  medicines: MedicineResponse[];
  total: number;
  query: string;
}
