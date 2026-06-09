// prisma/seed.ts
import { PrismaClient, MedicineType, MealTiming, UserRole, Gender, BloodGroup } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  console.log('🌱 Seeding DrNexora database...');

  // ── Clinic ──────────────────────────────────────────────────────────────────
  const clinic = await prisma.clinic.upsert({
    where: { slug: 'nexora-health-delhi' },
    update: {},
    create: {
      name: 'Nexora Health Clinic',
      slug: 'nexora-health-delhi',
      registrationNumber: 'DL/HC/2018/4521',
      address: 'Plot 14, Sector 7',
      city: 'New Delhi',
      state: 'Delhi',
      pincode: '110075',
      phone: '+91-11-4567-8901',
      email: 'info@nexorahealth.in',
      timezone: 'Asia/Kolkata',
      currency: 'INR',
      plan: 'PROFESSIONAL',
    },
  });
  console.log(`  ✓ Clinic: ${clinic.name} (${clinic.id})`);

  // ── Doctor User ──────────────────────────────────────────────────────────────
  const passwordHash = await bcrypt.hash('Nexora@2025!', 12);
  const doctor = await prisma.user.upsert({
    where: { email: 'dr.aditya@nexorahealth.in' },
    update: {},
    create: {
      clinicId: clinic.id,
      email: 'dr.aditya@nexorahealth.in',
      phone: '9876543200',
      passwordHash,
      role: UserRole.DOCTOR,
      firstName: 'Aditya',
      lastName: 'Sharma',
      isActive: true,
      isEmailVerified: true,
      doctorProfile: {
        create: {
          registrationNumber: 'DMC/R/2018/11453',
          stateMedicalCouncil: 'Delhi Medical Council',
          qualifications: ['MBBS', 'MD (Medicine)'],
          specialization: 'General Physician & Diabetologist',
          defaultConsultationFee: 500,
          consultationDurationMinutes: 15,
        },
      },
    },
  });
  console.log(`  ✓ Doctor: Dr. ${doctor.firstName} ${doctor.lastName}`);

  // ── Medicine Categories ──────────────────────────────────────────────────────
  const categories = await Promise.all([
    prisma.medicineCategory.upsert({
      where: { id: 'cat-analgesic' },
      update: {},
      create: { id: 'cat-analgesic', clinicId: clinic.id, name: 'Analgesic / Antipyretic', colorHex: '#3B82F6' },
    }),
    prisma.medicineCategory.upsert({
      where: { id: 'cat-antibiotic' },
      update: {},
      create: { id: 'cat-antibiotic', clinicId: clinic.id, name: 'Antibiotic', colorHex: '#F59E0B' },
    }),
    prisma.medicineCategory.upsert({
      where: { id: 'cat-antiallergic' },
      update: {},
      create: { id: 'cat-antiallergic', clinicId: clinic.id, name: 'Antiallergic / Antihistamine', colorHex: '#8B5CF6' },
    }),
    prisma.medicineCategory.upsert({
      where: { id: 'cat-gi' },
      update: {},
      create: { id: 'cat-gi', clinicId: clinic.id, name: 'GI / Antacid / PPI', colorHex: '#10B981' },
    }),
    prisma.medicineCategory.upsert({
      where: { id: 'cat-cardiac' },
      update: {},
      create: { id: 'cat-cardiac', clinicId: clinic.id, name: 'Cardiac / Antihypertensive', colorHex: '#EF4444' },
    }),
    prisma.medicineCategory.upsert({
      where: { id: 'cat-diabetic' },
      update: {},
      create: { id: 'cat-diabetic', clinicId: clinic.id, name: 'Antidiabetic', colorHex: '#EF4444' },
    }),
    prisma.medicineCategory.upsert({
      where: { id: 'cat-respiratory' },
      update: {},
      create: { id: 'cat-respiratory', clinicId: clinic.id, name: 'Respiratory / Bronchodilator', colorHex: '#06B6D4' },
    }),
    prisma.medicineCategory.upsert({
      where: { id: 'cat-thyroid' },
      update: {},
      create: { id: 'cat-thyroid', clinicId: clinic.id, name: 'Thyroid', colorHex: '#6366F1' },
    }),
    prisma.medicineCategory.upsert({
      where: { id: 'cat-derma' },
      update: {},
      create: { id: 'cat-derma', clinicId: clinic.id, name: 'Dermatological', colorHex: '#EC4899' },
    }),
    prisma.medicineCategory.upsert({
      where: { id: 'cat-vitamin' },
      update: {},
      create: { id: 'cat-vitamin', clinicId: clinic.id, name: 'Vitamins / Supplements', colorHex: '#F97316' },
    }),
  ]);
  console.log(`  ✓ Categories: ${categories.length} created`);

  const catMap: Record<string, string> = {
    analgesic: 'cat-analgesic',
    antibiotic: 'cat-antibiotic',
    antiallergic: 'cat-antiallergic',
    gi: 'cat-gi',
    cardiac: 'cat-cardiac',
    diabetic: 'cat-diabetic',
    respiratory: 'cat-respiratory',
    thyroid: 'cat-thyroid',
    derma: 'cat-derma',
    vitamin: 'cat-vitamin',
  };

  // ── Medicines ────────────────────────────────────────────────────────────────
  const medicineData: Array<{
    id: string;
    name: string;
    genericName: string;
    brandName: string;
    strength: string;
    type: MedicineType;
    category: string;
    isFavoriteDefault: boolean;
    useCountDefault: number;
    manufacturer?: string;
    composition?: string;
  }> = [
    { id: 'm-001', name: 'Paracetamol 500mg', genericName: 'Acetaminophen', brandName: 'Crocin', strength: '500mg', type: MedicineType.TABLET, category: 'analgesic', isFavoriteDefault: true, useCountDefault: 48, manufacturer: 'GSK', composition: 'Paracetamol 500mg' },
    { id: 'm-002', name: 'Amoxicillin 500mg', genericName: 'Amoxicillin', brandName: 'Mox', strength: '500mg', type: MedicineType.CAPSULE, category: 'antibiotic', isFavoriteDefault: true, useCountDefault: 31, manufacturer: 'Ranbaxy', composition: 'Amoxicillin trihydrate 500mg' },
    { id: 'm-003', name: 'Cetirizine 10mg', genericName: 'Cetirizine HCl', brandName: 'Zyrtec', strength: '10mg', type: MedicineType.TABLET, category: 'antiallergic', isFavoriteDefault: true, useCountDefault: 27, manufacturer: 'UCB', composition: 'Cetirizine hydrochloride 10mg' },
    { id: 'm-004', name: 'Omeprazole 20mg', genericName: 'Omeprazole', brandName: 'Prilosec', strength: '20mg', type: MedicineType.CAPSULE, category: 'gi', isFavoriteDefault: true, useCountDefault: 22, manufacturer: 'AstraZeneca', composition: 'Omeprazole 20mg' },
    { id: 'm-005', name: 'Azithromycin 500mg', genericName: 'Azithromycin', brandName: 'Zithromax', strength: '500mg', type: MedicineType.TABLET, category: 'antibiotic', isFavoriteDefault: false, useCountDefault: 19, manufacturer: 'Pfizer', composition: 'Azithromycin dihydrate 500mg' },
    { id: 'm-006', name: 'Metformin 500mg', genericName: 'Metformin HCl', brandName: 'Glucophage', strength: '500mg', type: MedicineType.TABLET, category: 'diabetic', isFavoriteDefault: true, useCountDefault: 44, manufacturer: 'Merck', composition: 'Metformin hydrochloride 500mg' },
    { id: 'm-007', name: 'Amlodipine 5mg', genericName: 'Amlodipine', brandName: 'Norvasc', strength: '5mg', type: MedicineType.TABLET, category: 'cardiac', isFavoriteDefault: true, useCountDefault: 38, manufacturer: 'Pfizer', composition: 'Amlodipine besylate 6.94mg (equiv. Amlodipine 5mg)' },
    { id: 'm-008', name: 'Atorvastatin 10mg', genericName: 'Atorvastatin', brandName: 'Lipitor', strength: '10mg', type: MedicineType.TABLET, category: 'cardiac', isFavoriteDefault: false, useCountDefault: 29, manufacturer: 'Pfizer', composition: 'Atorvastatin calcium 10mg' },
    { id: 'm-009', name: 'Pantoprazole 40mg', genericName: 'Pantoprazole', brandName: 'Pantocid', strength: '40mg', type: MedicineType.TABLET, category: 'gi', isFavoriteDefault: true, useCountDefault: 35, manufacturer: 'Sun Pharma', composition: 'Pantoprazole sodium sesquihydrate 45.1mg (equiv. Pantoprazole 40mg)' },
    { id: 'm-010', name: 'Levothyroxine 50mcg', genericName: 'Levothyroxine', brandName: 'Synthroid', strength: '50mcg', type: MedicineType.TABLET, category: 'thyroid', isFavoriteDefault: false, useCountDefault: 17, manufacturer: 'Abbott', composition: 'Levothyroxine sodium 50mcg' },
    { id: 'm-011', name: 'Salbutamol 100mcg', genericName: 'Salbutamol', brandName: 'Ventolin', strength: '100mcg/dose', type: MedicineType.INHALER, category: 'respiratory', isFavoriteDefault: false, useCountDefault: 12, manufacturer: 'GSK', composition: 'Salbutamol sulphate 120mcg (equiv. Salbutamol 100mcg)' },
    { id: 'm-012', name: 'Betamethasone 0.1%', genericName: 'Betamethasone', brandName: 'Betnovate', strength: '0.1%', type: MedicineType.CREAM, category: 'derma', isFavoriteDefault: false, useCountDefault: 9, manufacturer: 'GSK', composition: 'Betamethasone valerate 0.1%' },
    { id: 'm-013', name: 'Ciprofloxacin 500mg', genericName: 'Ciprofloxacin', brandName: 'Cipro', strength: '500mg', type: MedicineType.TABLET, category: 'antibiotic', isFavoriteDefault: false, useCountDefault: 21, manufacturer: 'Bayer', composition: 'Ciprofloxacin hydrochloride 583mg (equiv. Ciprofloxacin 500mg)' },
    { id: 'm-014', name: 'Dolo 650', genericName: 'Paracetamol', brandName: 'Dolo', strength: '650mg', type: MedicineType.TABLET, category: 'analgesic', isFavoriteDefault: true, useCountDefault: 52, manufacturer: 'Micro Labs', composition: 'Paracetamol 650mg' },
    { id: 'm-015', name: 'Montair LC', genericName: 'Montelukast + Levocetirizine', brandName: 'Montair LC', strength: '10mg/5mg', type: MedicineType.TABLET, category: 'antiallergic', isFavoriteDefault: true, useCountDefault: 33, manufacturer: 'Cipla', composition: 'Montelukast sodium 10mg + Levocetirizine hydrochloride 5mg' },
    { id: 'm-016', name: 'Vitamin D3 60000 IU', genericName: 'Cholecalciferol', brandName: 'Calcirol', strength: '60000 IU', type: MedicineType.CAPSULE, category: 'vitamin', isFavoriteDefault: false, useCountDefault: 26, manufacturer: 'Cadila', composition: 'Cholecalciferol 60000 IU' },
    { id: 'm-017', name: 'Pan 40', genericName: 'Pantoprazole', brandName: 'Pan', strength: '40mg', type: MedicineType.TABLET, category: 'gi', isFavoriteDefault: true, useCountDefault: 41, manufacturer: 'Alkem', composition: 'Pantoprazole 40mg' },
    { id: 'm-018', name: 'Deriphyllin', genericName: 'Theophylline + Etofylline', brandName: 'Deriphyllin', strength: '150mg', type: MedicineType.TABLET, category: 'respiratory', isFavoriteDefault: false, useCountDefault: 8, manufacturer: 'Franco-Indian', composition: 'Theophylline 50mg + Etofylline 100mg' },
    { id: 'm-019', name: 'Losartan 50mg', genericName: 'Losartan Potassium', brandName: 'Cozaar', strength: '50mg', type: MedicineType.TABLET, category: 'cardiac', isFavoriteDefault: false, useCountDefault: 24, manufacturer: 'MSD', composition: 'Losartan potassium 50mg' },
    { id: 'm-020', name: 'Glimepiride 2mg', genericName: 'Glimepiride', brandName: 'Amaryl', strength: '2mg', type: MedicineType.TABLET, category: 'diabetic', isFavoriteDefault: false, useCountDefault: 18, manufacturer: 'Sanofi', composition: 'Glimepiride 2mg' },
    { id: 'm-021', name: 'Ranitidine 150mg', genericName: 'Ranitidine HCl', brandName: 'Zinetac', strength: '150mg', type: MedicineType.TABLET, category: 'gi', isFavoriteDefault: false, useCountDefault: 14, manufacturer: 'GSK', composition: 'Ranitidine hydrochloride 168mg (equiv. Ranitidine 150mg)' },
    { id: 'm-022', name: 'Montelukast 10mg', genericName: 'Montelukast Sodium', brandName: 'Singulair', strength: '10mg', type: MedicineType.TABLET, category: 'respiratory', isFavoriteDefault: false, useCountDefault: 16, manufacturer: 'MSD', composition: 'Montelukast sodium 10.4mg (equiv. Montelukast 10mg)' },
    { id: 'm-023', name: 'Diclofenac 50mg', genericName: 'Diclofenac Sodium', brandName: 'Voveran', strength: '50mg', type: MedicineType.TABLET, category: 'analgesic', isFavoriteDefault: false, useCountDefault: 20, manufacturer: 'Novartis', composition: 'Diclofenac sodium 50mg' },
    { id: 'm-024', name: 'Domperidone 10mg', genericName: 'Domperidone', brandName: 'Domstal', strength: '10mg', type: MedicineType.TABLET, category: 'gi', isFavoriteDefault: false, useCountDefault: 22, manufacturer: 'Torrent', composition: 'Domperidone 10mg' },
    { id: 'm-025', name: 'Levocetirizine 5mg', genericName: 'Levocetirizine HCl', brandName: 'Xyzal', strength: '5mg', type: MedicineType.TABLET, category: 'antiallergic', isFavoriteDefault: false, useCountDefault: 15 },
  ];

  for (const m of medicineData) {
    const searchTokens = [m.name, m.genericName, m.brandName, m.strength].filter(Boolean).join(' ').toLowerCase();
    await prisma.medicine.upsert({
      where: { id: m.id },
      update: { searchTokens },
      create: {
        id: m.id,
        clinicId: clinic.id,
        categoryId: catMap[m.category],
        name: m.name,
        genericName: m.genericName,
        brandName: m.brandName,
        strength: m.strength,
        type: m.type,
        manufacturer: m.manufacturer ?? null,
        composition: m.composition ?? null,
        searchTokens,
        isActive: true,
        isGlobal: false,
        isApprovedByClinic: true,
      },
    });
  }
  console.log(`  ✓ Medicines: ${medicineData.length} seeded`);

  // ── Doctor Favorites ─────────────────────────────────────────────────────────
  const favorites = medicineData.filter((m) => m.isFavoriteDefault);
  for (let i = 0; i < favorites.length; i++) {
    await prisma.doctorFavoriteMedicine.upsert({
      where: { doctorId_medicineId: { doctorId: doctor.id, medicineId: favorites[i].id } },
      update: {},
      create: { doctorId: doctor.id, medicineId: favorites[i].id, sortOrder: i },
    });
  }
  console.log(`  ✓ Favorites: ${favorites.length} set for Dr. ${doctor.firstName}`);

  // ── Doctor Recent Medicines ──────────────────────────────────────────────────
  const recents = [...medicineData].sort((a, b) => b.useCountDefault - a.useCountDefault).slice(0, 15);
  for (const m of recents) {
    await prisma.doctorRecentMedicine.upsert({
      where: { doctorId_medicineId: { doctorId: doctor.id, medicineId: m.id } },
      update: {},
      create: { doctorId: doctor.id, medicineId: m.id, useCount: m.useCountDefault, usedAt: new Date() },
    });
  }
  console.log(`  ✓ Recents: ${recents.length} seeded`);

  // ── Dosage Presets ───────────────────────────────────────────────────────────
  const dosagePresetData = [
    { id: 'dp-1', label: '1-0-1', morningDose: 1, afternoonDose: 0, nightDose: 1, dosageNotation: '1-0-1', timing: MealTiming.AFTER_MEAL, durationOptions: [3, 5, 7, 10, 14], defaultDuration: 5, isDefault: true, sortOrder: 0 },
    { id: 'dp-2', label: '1-1-1', morningDose: 1, afternoonDose: 1, nightDose: 1, dosageNotation: '1-1-1', timing: MealTiming.AFTER_MEAL, durationOptions: [3, 5, 7, 10, 14], defaultDuration: 5, isDefault: true, sortOrder: 1 },
    { id: 'dp-3', label: '0-0-1', morningDose: 0, afternoonDose: 0, nightDose: 1, dosageNotation: '0-0-1', timing: MealTiming.AFTER_MEAL, durationOptions: [7, 14, 30, 90], defaultDuration: 30, isDefault: true, sortOrder: 2 },
    { id: 'dp-4', label: '1-0-0', morningDose: 1, afternoonDose: 0, nightDose: 0, dosageNotation: '1-0-0', timing: MealTiming.BEFORE_MEAL, durationOptions: [7, 14, 30, 90], defaultDuration: 30, isDefault: true, sortOrder: 3 },
    { id: 'dp-5', label: 'SOS', morningDose: 0, afternoonDose: 0, nightDose: 0, dosageNotation: 'SOS', timing: MealTiming.AS_NEEDED, durationOptions: [3, 5, 7], defaultDuration: 5, isDefault: true, sortOrder: 4 },
    { id: 'dp-6', label: 'BD', morningDose: 1, afternoonDose: 0, nightDose: 1, dosageNotation: 'BD', timing: MealTiming.AFTER_MEAL, durationOptions: [5, 7, 10, 14], defaultDuration: 7, isDefault: true, sortOrder: 5 },
    { id: 'dp-7', label: 'OD', morningDose: 1, afternoonDose: 0, nightDose: 0, dosageNotation: 'OD', timing: MealTiming.EMPTY_STOMACH, durationOptions: [7, 14, 30], defaultDuration: 14, isDefault: true, sortOrder: 6 },
    { id: 'dp-8', label: 'HS', morningDose: 0, afternoonDose: 0, nightDose: 1, dosageNotation: 'HS', timing: MealTiming.BEDTIME, durationOptions: [7, 14, 30], defaultDuration: 30, isDefault: true, sortOrder: 7 },
  ];

  for (const dp of dosagePresetData) {
    await prisma.dosagePreset.upsert({
      where: { id: dp.id },
      update: {},
      create: {
        id: dp.id,
        clinicId: clinic.id,
        label: dp.label,
        morningDose: dp.morningDose,
        afternoonDose: dp.afternoonDose,
        nightDose: dp.nightDose,
        dosageNotation: dp.dosageNotation,
        timing: dp.timing,
        durationOptions: dp.durationOptions,
        defaultDuration: dp.defaultDuration,
        isDefault: dp.isDefault,
        sortOrder: dp.sortOrder,
      },
    });
  }
  console.log(`  ✓ Dosage Presets: ${dosagePresetData.length} seeded`);

  // ── Demo Patient ─────────────────────────────────────────────────────────────
  const patient = await prisma.patient.upsert({
    where: { clinicId_uhid: { clinicId: clinic.id, uhid: 'UHID-2024-0391' } },
    update: {},
    create: {
      clinicId: clinic.id,
      uhid: 'UHID-2024-0391',
      firstName: 'Arjun',
      lastName: 'Mehta',
      age: 34,
      ageUnit: 'years',
      gender: Gender.MALE,
      bloodGroup: BloodGroup.B_POSITIVE,
      phone: '9876543210',
      allergies: ['Penicillin', 'Sulfa drugs'],
      chronicConditions: ['Type 2 Diabetes', 'Hypertension'],
      currentMedications: ['Metformin 500mg', 'Amlodipine 5mg'],
    },
  });
  console.log(`  ✓ Patient: ${patient.firstName} ${patient.lastName} (${patient.uhid})`);

  // ── Prescription Templates ───────────────────────────────────────────────────
  const templates = [
    { id: 't-001', name: 'Viral Fever – Adult', diagnosis: ['Viral fever', 'Upper respiratory infection'], advice: 'Rest, adequate hydration, avoid cold exposure', usageCount: 23 },
    { id: 't-002', name: 'Hypertension Follow-up', diagnosis: ['Essential hypertension'], advice: 'Low salt diet, regular exercise, stress reduction', usageCount: 41 },
    { id: 't-003', name: 'Type 2 DM Review', diagnosis: ['Type 2 diabetes mellitus'], advice: 'Dietary compliance, exercise, home glucose monitoring', usageCount: 38 },
    { id: 't-004', name: 'Acute Gastroenteritis', diagnosis: ['Acute gastroenteritis', 'Dehydration'], advice: 'ORS, bland diet, avoid spicy/oily food', usageCount: 19 },
    { id: 't-005', name: 'Seasonal Allergy', diagnosis: ['Allergic rhinitis', 'Bronchial asthma'], advice: 'Avoid allergens, use mask outdoors', usageCount: 15 },
  ];

  for (const t of templates) {
    await prisma.prescriptionTemplate.upsert({
      where: { id: t.id },
      update: {},
      create: {
        id: t.id,
        clinicId: clinic.id,
        doctorId: doctor.id,
        name: t.name,
        diagnosis: t.diagnosis,
        advice: t.advice,
        isShared: true,
        usageCount: t.usageCount,
      },
    });
  }
  console.log(`  ✓ Templates: ${templates.length} seeded`);

  console.log('\n✅ Seed complete.');
  console.log(`\n📋 Login credentials:`);
  console.log(`   Email: dr.aditya@nexorahealth.in`);
  console.log(`   Password: Nexora@2025!`);
  console.log(`   Patient UHID: UHID-2024-0391`);
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

// ── Populate searchTokens for all medicines ──────────────────────────────────
const allMedicines = await prisma.medicine.findMany({ select: { id: true, name: true, genericName: true, brandName: true } });
for (const med of allMedicines) {
  const tokens = [med.name, med.genericName, med.brandName].filter(Boolean).join(' ').toLowerCase();
  await prisma.medicine.update({ where: { id: med.id }, data: { searchTokens: tokens } });
}
console.log(`  ✓ searchTokens populated for ${allMedicines.length} medicines`);

