import { z } from "zod";
import { MealTiming, MedicineType, MedicineRoute, PrescriptionStatus, Gender, BloodGroup } from "../types";

// ─── ENUMS ────────────────────────────────────────────────────────────────────

export const MealTimingSchema = z.nativeEnum(MealTiming);
export const MedicineTypeSchema = z.nativeEnum(MedicineType);
export const MedicineRouteSchema = z.nativeEnum(MedicineRoute);
export const PrescriptionStatusSchema = z.nativeEnum(PrescriptionStatus);
export const GenderSchema = z.nativeEnum(Gender);
export const BloodGroupSchema = z.nativeEnum(BloodGroup);

// ─── DOMAIN ───────────────────────────────────────────────────────────────────

export const PatientSchema = z.object({
  id: z.string().min(1),
  uhid: z.string().min(1),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  age: z.number().int().min(0).max(150),
  gender: GenderSchema,
  phone: z.string().min(10),
  bloodGroup: BloodGroupSchema,
  allergies: z.array(z.string()),
  chronicConditions: z.array(z.string()),
  currentMedications: z.array(z.string()),
});

export const DoctorSchema = z.object({
  id: z.string().min(1),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  specialization: z.string().min(1),
  registrationNumber: z.string().min(1),
  qualifications: z.array(z.string()),
  clinicName: z.string().min(1),
  clinicAddress: z.string().min(1),
  clinicPhone: z.string().min(1),
});

export const MedicineSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  genericName: z.string().min(1),
  brandName: z.string().min(1),
  strength: z.string().min(1),
  type: MedicineTypeSchema,
  route: MedicineRouteSchema,
  composition: z.string().nullable(),
  categoryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  isFavorite: z.boolean(),
  useCount: z.number().int().min(0),
});

export const DosagePresetSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  morningDose: z.number().min(0),
  afternoonDose: z.number().min(0),
  nightDose: z.number().min(0),
  dosageNotation: z.string().min(1),
  timing: MealTimingSchema,
  durationOptions: z.array(z.number().int().positive()),
  defaultDuration: z.number().int().positive(),
});

export const PrescriptionItemSchema = z.object({
  id: z.string().min(1),
  medicineId: z.string().min(1),
  medicineName: z.string().min(1),
  genericName: z.string().min(1),
  strength: z.string().min(1),
  medicineType: MedicineTypeSchema,
  route: MedicineRouteSchema,
  selectedPreset: DosagePresetSchema.nullable(),
  durationDays: z.number().int().min(0),
  timing: MealTimingSchema,
  instructions: z.string(),
  sortOrder: z.number().int().min(0),
});

// ─── FORM SCHEMAS ─────────────────────────────────────────────────────────────

export const ConsultationDraftSchema = z.object({
  complaints: z.string(),
  diagnosis: z.array(z.string()),
  advice: z.string(),
  followUpDate: z.string(),
  followUpNotes: z.string(),
});

export const SavePrescriptionPayloadSchema = z.object({
  rxNumber: z.string().min(1),
  patientId: z.string().min(1),
  doctorId: z.string().min(1),
  status: PrescriptionStatusSchema,
  items: z.array(PrescriptionItemSchema.omit({ id: true })),
  consultation: ConsultationDraftSchema,
});

// ─── INFERRED TYPES ───────────────────────────────────────────────────────────

export type PatientInput = z.infer<typeof PatientSchema>;
export type DoctorInput = z.infer<typeof DoctorSchema>;
export type MedicineInput = z.infer<typeof MedicineSchema>;
export type DosagePresetInput = z.infer<typeof DosagePresetSchema>;
export type PrescriptionItemInput = z.infer<typeof PrescriptionItemSchema>;
export type ConsultationDraftInput = z.infer<typeof ConsultationDraftSchema>;
export type SavePrescriptionPayloadInput = z.infer<typeof SavePrescriptionPayloadSchema>;
