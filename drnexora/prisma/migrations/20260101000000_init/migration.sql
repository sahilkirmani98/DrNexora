-- DrNexora initial migration
-- This is the baseline schema migration generated from prisma/schema.prisma
-- Run: pnpm prisma migrate deploy

-- Enums
CREATE TYPE "UserRole" AS ENUM ('SUPER_ADMIN','CLINIC_ADMIN','DOCTOR','NURSE','RECEPTIONIST','PHARMACIST','LAB_TECHNICIAN');
CREATE TYPE "Gender" AS ENUM ('MALE','FEMALE','OTHER');
CREATE TYPE "BloodGroup" AS ENUM ('A_POSITIVE','A_NEGATIVE','B_POSITIVE','B_NEGATIVE','AB_POSITIVE','AB_NEGATIVE','O_POSITIVE','O_NEGATIVE');
CREATE TYPE "MedicineType" AS ENUM ('TABLET','CAPSULE','SYRUP','INJECTION','CREAM','DROPS','INHALER','SUSPENSION','OTHER');
CREATE TYPE "MedicineRoute" AS ENUM ('ORAL','TOPICAL','INHALATION','INJECTION','OPHTHALMIC','OTIC','NASAL','RECTAL','SUBLINGUAL','TRANSDERMAL','OTHER');
CREATE TYPE "MealTiming" AS ENUM ('BEFORE_MEAL','AFTER_MEAL','WITH_MEAL','EMPTY_STOMACH','AS_NEEDED','BEDTIME');
CREATE TYPE "PrescriptionStatus" AS ENUM ('DRAFT','FINAL','CANCELLED');
CREATE TYPE "AppointmentStatus" AS ENUM ('SCHEDULED','CHECKED_IN','IN_PROGRESS','COMPLETED','CANCELLED','NO_SHOW');
CREATE TYPE "SubscriptionStatus" AS ENUM ('TRIAL','ACTIVE','EXPIRED','SUSPENDED','CANCELLED');
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING','VERIFIED','FAILED','REFUNDED');

-- clinics
CREATE TABLE "clinics" (
  "id" TEXT NOT NULL, "name" TEXT NOT NULL, "slug" TEXT NOT NULL,
  "registrationNumber" TEXT, "address" TEXT, "city" TEXT, "state" TEXT,
  "pincode" TEXT, "phone" TEXT, "email" TEXT, "logoUrl" TEXT,
  "timezone" TEXT NOT NULL DEFAULT 'Asia/Kolkata', "currency" TEXT NOT NULL DEFAULT 'INR',
  "plan" TEXT NOT NULL DEFAULT 'FREE', "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL, "deletedAt" TIMESTAMP(3),
  CONSTRAINT "clinics_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "clinics_slug_key" ON "clinics"("slug");

-- users
CREATE TABLE "users" (
  "id" TEXT NOT NULL, "clinicId" TEXT, "email" TEXT NOT NULL, "phone" TEXT,
  "passwordHash" TEXT NOT NULL, "role" "UserRole" NOT NULL,
  "firstName" TEXT NOT NULL, "lastName" TEXT NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true, "isEmailVerified" BOOLEAN NOT NULL DEFAULT false,
  "failedLoginAttempts" INTEGER NOT NULL DEFAULT 0, "lockedUntil" TIMESTAMP(3),
  "lastLoginAt" TIMESTAMP(3), "refreshTokenHash" TEXT, "refreshTokenIssuedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL, "deletedAt" TIMESTAMP(3),
  CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE INDEX "users_clinicId_role_idx" ON "users"("clinicId","role");

-- doctor_profiles
CREATE TABLE "doctor_profiles" (
  "id" TEXT NOT NULL, "doctorId" TEXT NOT NULL,
  "registrationNumber" TEXT NOT NULL, "stateMedicalCouncil" TEXT,
  "qualifications" TEXT[] NOT NULL DEFAULT '{}',
  "specialization" TEXT, "defaultConsultationFee" DECIMAL(10,2),
  "consultationDurationMinutes" INTEGER NOT NULL DEFAULT 15,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "doctor_profiles_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "doctor_profiles_doctorId_key" ON "doctor_profiles"("doctorId");

-- patients
CREATE TABLE "patients" (
  "id" TEXT NOT NULL, "clinicId" TEXT NOT NULL, "uhid" TEXT NOT NULL,
  "firstName" TEXT NOT NULL, "lastName" TEXT NOT NULL, "age" INTEGER,
  "ageUnit" TEXT NOT NULL DEFAULT 'years', "gender" "Gender" NOT NULL,
  "bloodGroup" "BloodGroup" NOT NULL, "phone" TEXT, "email" TEXT,
  "allergies" TEXT[] NOT NULL DEFAULT '{}',
  "chronicConditions" TEXT[] NOT NULL DEFAULT '{}',
  "currentMedications" TEXT[] NOT NULL DEFAULT '{}',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL, "deletedAt" TIMESTAMP(3),
  CONSTRAINT "patients_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "patients_clinicId_uhid_key" ON "patients"("clinicId","uhid");
CREATE INDEX "patients_clinicId_idx" ON "patients"("clinicId");
CREATE INDEX "patients_clinicId_phone_idx" ON "patients"("clinicId","phone");

-- appointments
CREATE TABLE "appointments" (
  "id" TEXT NOT NULL, "clinicId" TEXT NOT NULL, "patientId" TEXT NOT NULL,
  "doctorId" TEXT NOT NULL, "scheduledAt" TIMESTAMP(3) NOT NULL,
  "status" "AppointmentStatus" NOT NULL DEFAULT 'SCHEDULED',
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL, "deletedAt" TIMESTAMP(3),
  CONSTRAINT "appointments_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "appointments_clinicId_patientId_idx" ON "appointments"("clinicId","patientId");
CREATE INDEX "appointments_clinicId_doctorId_idx" ON "appointments"("clinicId","doctorId");
CREATE INDEX "appointments_clinicId_scheduledAt_idx" ON "appointments"("clinicId","scheduledAt");

-- medicine_categories
CREATE TABLE "medicine_categories" (
  "id" TEXT NOT NULL, "clinicId" TEXT NOT NULL,
  "name" TEXT NOT NULL, "colorHex" TEXT NOT NULL DEFAULT '#64748B',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "medicine_categories_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "medicine_categories_clinicId_idx" ON "medicine_categories"("clinicId");

-- medicines
CREATE TABLE "medicines" (
  "id" TEXT NOT NULL, "clinicId" TEXT NOT NULL, "categoryId" TEXT,
  "name" TEXT NOT NULL, "genericName" TEXT, "brandName" TEXT,
  "strength" TEXT, "type" "MedicineType" NOT NULL DEFAULT 'TABLET',
  "route" "MedicineRoute" NOT NULL DEFAULT 'ORAL',
  "manufacturer" TEXT, "composition" TEXT, "searchTokens" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true, "isGlobal" BOOLEAN NOT NULL DEFAULT false,
  "isApprovedByClinic" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL, "deletedAt" TIMESTAMP(3),
  CONSTRAINT "medicines_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "medicines_clinicId_name_idx" ON "medicines"("clinicId","name");
CREATE INDEX "medicines_genericName_idx" ON "medicines"("genericName");
CREATE INDEX "medicines_brandName_idx" ON "medicines"("brandName");
CREATE INDEX "medicines_clinicId_searchTokens_idx" ON "medicines"("clinicId","searchTokens");

-- doctor_favorite_medicines
CREATE TABLE "doctor_favorite_medicines" (
  "id" TEXT NOT NULL, "doctorId" TEXT NOT NULL, "medicineId" TEXT NOT NULL,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "doctor_favorite_medicines_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "doctor_favorite_medicines_doctorId_medicineId_key" ON "doctor_favorite_medicines"("doctorId","medicineId");
CREATE INDEX "doctor_favorite_medicines_doctorId_idx" ON "doctor_favorite_medicines"("doctorId");

-- doctor_recent_medicines
CREATE TABLE "doctor_recent_medicines" (
  "id" TEXT NOT NULL, "doctorId" TEXT NOT NULL, "medicineId" TEXT NOT NULL,
  "useCount" INTEGER NOT NULL DEFAULT 1,
  "usedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "doctor_recent_medicines_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "doctor_recent_medicines_doctorId_medicineId_key" ON "doctor_recent_medicines"("doctorId","medicineId");
CREATE INDEX "doctor_recent_medicines_doctorId_usedAt_idx" ON "doctor_recent_medicines"("doctorId","usedAt" DESC);

-- dosage_presets
CREATE TABLE "dosage_presets" (
  "id" TEXT NOT NULL, "clinicId" TEXT NOT NULL, "doctorId" TEXT,
  "medicineId" TEXT, "label" TEXT NOT NULL,
  "morningDose" DECIMAL(5,2) NOT NULL DEFAULT 0,
  "afternoonDose" DECIMAL(5,2) NOT NULL DEFAULT 0,
  "nightDose" DECIMAL(5,2) NOT NULL DEFAULT 0,
  "dosageNotation" TEXT NOT NULL,
  "timing" "MealTiming" NOT NULL DEFAULT 'AFTER_MEAL',
  "durationOptions" INTEGER[] NOT NULL DEFAULT '{}',
  "defaultDuration" INTEGER, "isDefault" BOOLEAN NOT NULL DEFAULT false,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "dosage_presets_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "dosage_presets_clinicId_doctorId_idx" ON "dosage_presets"("clinicId","doctorId");

-- prescriptions
CREATE TABLE "prescriptions" (
  "id" TEXT NOT NULL, "clinicId" TEXT NOT NULL,
  "patientId" TEXT NOT NULL, "doctorId" TEXT NOT NULL,
  "appointmentId" TEXT, "prescriptionNumber" TEXT NOT NULL,
  "status" "PrescriptionStatus" NOT NULL DEFAULT 'DRAFT',
  "diagnosis" TEXT[] NOT NULL DEFAULT '{}',
  "complaints" TEXT, "advice" TEXT, "examinationFindings" TEXT,
  "notes" TEXT, "followUpDate" TIMESTAMP(3), "followUpNotes" TEXT,
  "finalizedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL, "deletedAt" TIMESTAMP(3),
  CONSTRAINT "prescriptions_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "prescriptions_appointmentId_key" ON "prescriptions"("appointmentId");
CREATE UNIQUE INDEX "prescriptions_clinicId_prescriptionNumber_key" ON "prescriptions"("clinicId","prescriptionNumber");
CREATE INDEX "prescriptions_clinicId_patientId_idx" ON "prescriptions"("clinicId","patientId");
CREATE INDEX "prescriptions_clinicId_doctorId_status_idx" ON "prescriptions"("clinicId","doctorId","status");

-- prescription_items
CREATE TABLE "prescription_items" (
  "id" TEXT NOT NULL, "prescriptionId" TEXT NOT NULL, "medicineId" TEXT,
  "medicineName" TEXT NOT NULL, "genericName" TEXT, "strength" TEXT,
  "medicineType" "MedicineType" NOT NULL DEFAULT 'TABLET',
  "route" "MedicineRoute" NOT NULL DEFAULT 'ORAL',
  "dosageNotation" TEXT NOT NULL,
  "morningDose" DECIMAL(5,2) NOT NULL DEFAULT 0,
  "afternoonDose" DECIMAL(5,2) NOT NULL DEFAULT 0,
  "nightDose" DECIMAL(5,2) NOT NULL DEFAULT 0,
  "timing" "MealTiming" NOT NULL DEFAULT 'AFTER_MEAL',
  "durationDays" INTEGER, "durationLabel" TEXT, "quantity" INTEGER,
  "instructions" TEXT, "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "prescription_items_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "prescription_items_prescriptionId_idx" ON "prescription_items"("prescriptionId");

-- prescription_templates
CREATE TABLE "prescription_templates" (
  "id" TEXT NOT NULL, "clinicId" TEXT NOT NULL, "doctorId" TEXT NOT NULL,
  "name" TEXT NOT NULL, "diagnosis" TEXT[] NOT NULL DEFAULT '{}',
  "advice" TEXT, "isShared" BOOLEAN NOT NULL DEFAULT false,
  "usageCount" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "prescription_templates_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "prescription_templates_clinicId_doctorId_idx" ON "prescription_templates"("clinicId","doctorId");

-- subscriptions
CREATE TABLE "subscriptions" (
  "id" TEXT NOT NULL, "clinicId" TEXT NOT NULL,
  "status" "SubscriptionStatus" NOT NULL DEFAULT 'TRIAL',
  "trialStartDate" TIMESTAMP(3) NOT NULL,
  "trialEndDate" TIMESTAMP(3) NOT NULL,
  "activationDate" TIMESTAMP(3), "expiryDate" TIMESTAMP(3),
  "activatedBy" TEXT, "planName" TEXT NOT NULL DEFAULT 'STANDARD',
  "planAmount" DECIMAL(10,2) NOT NULL DEFAULT 999.00,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "subscriptions_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "subscriptions_clinicId_key" ON "subscriptions"("clinicId");

-- payment_records
CREATE TABLE "payment_records" (
  "id" TEXT NOT NULL, "clinicId" TEXT NOT NULL, "subscriptionId" TEXT NOT NULL,
  "amount" DECIMAL(10,2) NOT NULL, "transactionId" TEXT NOT NULL,
  "paymentDate" TIMESTAMP(3) NOT NULL, "upiId" TEXT, "notes" TEXT,
  "paymentStatus" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
  "activatedBy" TEXT, "verifiedAt" TIMESTAMP(3), "rejectionReason" TEXT,
  "activationDate" TIMESTAMP(3), "expiryDate" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "payment_records_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "payment_records_subscriptionId_idx" ON "payment_records"("subscriptionId");
CREATE INDEX "payment_records_clinicId_paymentStatus_idx" ON "payment_records"("clinicId","paymentStatus");

-- Foreign Keys
ALTER TABLE "users" ADD CONSTRAINT "users_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "doctor_profiles" ADD CONSTRAINT "doctor_profiles_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "patients" ADD CONSTRAINT "patients_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "medicine_categories" ADD CONSTRAINT "medicine_categories_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "medicines" ADD CONSTRAINT "medicines_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "medicines" ADD CONSTRAINT "medicines_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "medicine_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "doctor_favorite_medicines" ADD CONSTRAINT "doctor_favorite_medicines_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "doctor_favorite_medicines" ADD CONSTRAINT "doctor_favorite_medicines_medicineId_fkey" FOREIGN KEY ("medicineId") REFERENCES "medicines"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "doctor_recent_medicines" ADD CONSTRAINT "doctor_recent_medicines_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "doctor_recent_medicines" ADD CONSTRAINT "doctor_recent_medicines_medicineId_fkey" FOREIGN KEY ("medicineId") REFERENCES "medicines"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "dosage_presets" ADD CONSTRAINT "dosage_presets_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "dosage_presets" ADD CONSTRAINT "dosage_presets_medicineId_fkey" FOREIGN KEY ("medicineId") REFERENCES "medicines"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "prescriptions" ADD CONSTRAINT "prescriptions_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "prescriptions" ADD CONSTRAINT "prescriptions_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "prescriptions" ADD CONSTRAINT "prescriptions_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "prescriptions" ADD CONSTRAINT "prescriptions_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "prescription_items" ADD CONSTRAINT "prescription_items_prescriptionId_fkey" FOREIGN KEY ("prescriptionId") REFERENCES "prescriptions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "prescription_items" ADD CONSTRAINT "prescription_items_medicineId_fkey" FOREIGN KEY ("medicineId") REFERENCES "medicines"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "prescription_templates" ADD CONSTRAINT "prescription_templates_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "prescription_templates" ADD CONSTRAINT "prescription_templates_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "payment_records" ADD CONSTRAINT "payment_records_subscriptionId_fkey" FOREIGN KEY ("subscriptionId") REFERENCES "subscriptions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
