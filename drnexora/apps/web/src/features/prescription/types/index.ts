// ─── ENUMS ────────────────────────────────────────────────────────────────────

export enum MedicineType {
  TABLET = "TABLET",
  CAPSULE = "CAPSULE",
  SYRUP = "SYRUP",
  INJECTION = "INJECTION",
  CREAM = "CREAM",
  DROPS = "DROPS",
  INHALER = "INHALER",
  SUSPENSION = "SUSPENSION",
  OTHER = "OTHER",
}

/**
 * MedicineRoute — route of administration.
 * Mirrors the MedicineRoute enum in prisma/schema.prisma and
 * the backend medicine-response.dto.ts / prescription-item.dto.ts.
 * This was previously missing from the frontend types, causing
 * TypeScript errors in components that imported `route` from API responses.
 */
export enum MedicineRoute {
  ORAL = "ORAL",
  TOPICAL = "TOPICAL",
  INHALATION = "INHALATION",
  INJECTION = "INJECTION",
  OPHTHALMIC = "OPHTHALMIC",
  OTIC = "OTIC",
  NASAL = "NASAL",
  RECTAL = "RECTAL",
  SUBLINGUAL = "SUBLINGUAL",
  TRANSDERMAL = "TRANSDERMAL",
  OTHER = "OTHER",
}

export enum MealTiming {
  BEFORE_MEAL = "BEFORE_MEAL",
  AFTER_MEAL = "AFTER_MEAL",
  WITH_MEAL = "WITH_MEAL",
  EMPTY_STOMACH = "EMPTY_STOMACH",
  AS_NEEDED = "AS_NEEDED",
  BEDTIME = "BEDTIME",
}

export enum PrescriptionStatus {
  DRAFT = "DRAFT",
  FINAL = "FINAL",
  CANCELLED = "CANCELLED",
}

export enum Gender {
  MALE = "MALE",
  FEMALE = "FEMALE",
  OTHER = "OTHER",
}

export enum BloodGroup {
  A_POSITIVE = "A_POSITIVE",
  A_NEGATIVE = "A_NEGATIVE",
  B_POSITIVE = "B_POSITIVE",
  B_NEGATIVE = "B_NEGATIVE",
  AB_POSITIVE = "AB_POSITIVE",
  AB_NEGATIVE = "AB_NEGATIVE",
  O_POSITIVE = "O_POSITIVE",
  O_NEGATIVE = "O_NEGATIVE",
}

// ─── DOMAIN MODELS ────────────────────────────────────────────────────────────

export interface Patient {
  id: string;
  uhid: string;
  firstName: string;
  lastName: string;
  age: number;
  gender: Gender;
  phone: string;
  bloodGroup: BloodGroup;
  allergies: string[];
  chronicConditions: string[];
  currentMedications: string[];
}

export interface Doctor {
  id: string;
  firstName: string;
  lastName: string;
  specialization: string;
  registrationNumber: string;
  qualifications: string[];
  clinicName: string;
  clinicAddress: string;
  clinicPhone: string;
}

export interface Medicine {
  id: string;
  name: string;
  genericName: string;
  brandName: string;
  strength: string;
  type: MedicineType;
  /** Route of administration — now correctly typed */
  route: MedicineRoute;
  composition: string | null;
  categoryColor: string;
  isFavorite: boolean;
  useCount: number;
}

export interface DosagePreset {
  id: string;
  label: string;
  morningDose: number;
  afternoonDose: number;
  nightDose: number;
  dosageNotation: string;
  timing: MealTiming;
  durationOptions: number[];
  defaultDuration: number;
}

export interface PrescriptionItem {
  id: string;
  medicineId: string;
  medicineName: string;
  genericName: string;
  strength: string;
  medicineType: MedicineType;
  /** Route stored on each item — mirrors PrescriptionItem.route in schema */
  route: MedicineRoute;
  selectedPreset: DosagePreset | null;
  durationDays: number;
  timing: MealTiming;
  instructions: string;
  sortOrder: number;
}

export interface PrescriptionTemplate {
  id: string;
  name: string;
  diagnosis: string[];
  usageCount: number;
}

export interface PrescriptionHistoryEntry {
  id: string;
  rxNum: string;
  date: string;
  diagnosis: string[];
  medicines: number;
  status: PrescriptionStatus;
  followUpDate: string | null;
}

// ─── FORM / DRAFT STATE TYPES ─────────────────────────────────────────────────

export interface ConsultationDraft {
  complaints: string;
  diagnosis: string[];
  advice: string;
  followUpDate: string;
  followUpNotes: string;
}

export interface PrescriptionDraft {
  rxNumber: string;
  rxStatus: PrescriptionStatus;
  patient: Patient | null;
  doctor: Doctor | null;
  items: PrescriptionItem[];
  consultation: ConsultationDraft;
  finalized: boolean;
  lastSavedAt: string | null;
  isDirty: boolean;
}

// ─── UI STATE TYPES ───────────────────────────────────────────────────────────

export type MainTab = "consultation" | "preview" | "history";
export type MedicineTab = "favorites" | "recents" | "search" | "all";

export interface UIState {
  activeTab: MainTab;
  medicineTab: MedicineTab;
  searchQuery: string;
  showTemplates: boolean;
}

// ─── API RESPONSE TYPES ───────────────────────────────────────────────────────

export interface ApiResponse<T> {
  data: T;
  success: boolean;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface SavePrescriptionPayload {
  rxNumber: string;
  patientId: string;
  doctorId: string;
  status: PrescriptionStatus;
  items: Omit<PrescriptionItem, "id">[];
  consultation: ConsultationDraft;
}

export interface SavePrescriptionResponse {
  id: string;
  rxNumber: string;
  status: PrescriptionStatus;
  createdAt: string;
}
