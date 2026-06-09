// src/prescriptions/dto/prescription-response.dto.ts
import type {
  PrescriptionStatus,
  MedicineType,
  MedicineRoute,
  MealTiming,
} from '@prisma/client';

// ── Item ──────────────────────────────────────────────────────────────────────

export interface PrescriptionItemResponse {
  id: string;
  medicineId: string | null;
  medicineName: string;
  genericName: string | null;
  strength: string | null;
  medicineType: MedicineType;
  route: MedicineRoute;
  dosageNotation: string;
  morningDose: number;
  afternoonDose: number;
  nightDose: number;
  timing: MealTiming;
  durationDays: number | null;
  durationLabel: string | null;
  quantity: number | null;
  instructions: string | null;
  sortOrder: number;
}

// ── Embedded snapshots ────────────────────────────────────────────────────────

export interface PatientSnapshotResponse {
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
}

export interface DoctorProfileSnapshotResponse {
  registrationNumber: string;
  qualifications: string[];
  specialization: string | null;
}

export interface DoctorSnapshotResponse {
  id: string;
  firstName: string;
  lastName: string;
  role: string;
  doctorProfile: DoctorProfileSnapshotResponse | null;
}

// ── Full prescription ─────────────────────────────────────────────────────────

export interface PrescriptionResponse {
  id: string;
  prescriptionNumber: string;
  clinicId: string;
  patientId: string;
  doctorId: string;
  appointmentId: string | null;
  status: PrescriptionStatus;
  diagnosis: string[];
  complaints: string | null;
  advice: string | null;
  examinationFindings: string | null;
  notes: string | null;
  followUpDate: string | null; // "YYYY-MM-DD"
  followUpNotes: string | null;
  items: PrescriptionItemResponse[];
  patient: PatientSnapshotResponse;
  doctor: DoctorSnapshotResponse;
  finalizedAt: string | null; // ISO datetime
  createdAt: string;           // ISO datetime
  updatedAt: string;           // ISO datetime
}

// ── History ───────────────────────────────────────────────────────────────────

export interface PrescriptionHistoryEntryResponse {
  id: string;
  rxNum: string;
  date: string;                // Formatted date string, e.g. "01 Aug 2025"
  status: PrescriptionStatus;
  diagnosis: string[];
  medicines: number;           // item count
  followUpDate: string | null; // "YYYY-MM-DD"
}

export interface PrescriptionHistoryResponse {
  entries: PrescriptionHistoryEntryResponse[];
  total: number;
  patientId: string;
}

// ── Medicine search (re-exported for controller typing convenience) ────────────

export interface MedicineSearchResultResponse {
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

export interface MedicineSearchResponse {
  medicines: MedicineSearchResultResponse[];
  total: number;
  query: string;
}
