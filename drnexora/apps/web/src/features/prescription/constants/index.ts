import { MealTiming, MedicineType, type DosagePreset, type PrescriptionTemplate } from "../types";

// ─── DISPLAY MAPS ─────────────────────────────────────────────────────────────

export const TIMING_LABELS: Record<MealTiming, string> = {
  [MealTiming.BEFORE_MEAL]: "Before Meal",
  [MealTiming.AFTER_MEAL]: "After Meal",
  [MealTiming.WITH_MEAL]: "With Meal",
  [MealTiming.EMPTY_STOMACH]: "Empty Stomach",
  [MealTiming.AS_NEEDED]: "As Needed",
  [MealTiming.BEDTIME]: "Bedtime",
};

export const TYPE_ICONS: Record<MedicineType, string> = {
  [MedicineType.TABLET]: "💊",
  [MedicineType.CAPSULE]: "💊",
  [MedicineType.SYRUP]: "🧴",
  [MedicineType.INJECTION]: "💉",
  [MedicineType.CREAM]: "🪷",
  [MedicineType.DROPS]: "💧",
  [MedicineType.INHALER]: "🫁",
  [MedicineType.SUSPENSION]: "🧪",
  [MedicineType.OTHER]: "🔬",
};

// ─── DOSAGE PRESETS ───────────────────────────────────────────────────────────

export const DOSAGE_PRESETS: DosagePreset[] = [
  {
    id: "dp-1",
    label: "1-0-1",
    morningDose: 1,
    afternoonDose: 0,
    nightDose: 1,
    dosageNotation: "1-0-1",
    timing: MealTiming.AFTER_MEAL,
    durationOptions: [3, 5, 7, 10, 14],
    defaultDuration: 5,
  },
  {
    id: "dp-2",
    label: "1-1-1",
    morningDose: 1,
    afternoonDose: 1,
    nightDose: 1,
    dosageNotation: "1-1-1",
    timing: MealTiming.AFTER_MEAL,
    durationOptions: [3, 5, 7, 10, 14],
    defaultDuration: 5,
  },
  {
    id: "dp-3",
    label: "0-0-1",
    morningDose: 0,
    afternoonDose: 0,
    nightDose: 1,
    dosageNotation: "0-0-1",
    timing: MealTiming.AFTER_MEAL,
    durationOptions: [7, 14, 30, 90],
    defaultDuration: 30,
  },
  {
    id: "dp-4",
    label: "1-0-0",
    morningDose: 1,
    afternoonDose: 0,
    nightDose: 0,
    dosageNotation: "1-0-0",
    timing: MealTiming.BEFORE_MEAL,
    durationOptions: [7, 14, 30, 90],
    defaultDuration: 30,
  },
  {
    id: "dp-5",
    label: "SOS",
    morningDose: 0,
    afternoonDose: 0,
    nightDose: 0,
    dosageNotation: "SOS",
    timing: MealTiming.AS_NEEDED,
    durationOptions: [3, 5, 7],
    defaultDuration: 5,
  },
  {
    id: "dp-6",
    label: "BD",
    morningDose: 1,
    afternoonDose: 0,
    nightDose: 1,
    dosageNotation: "BD",
    timing: MealTiming.AFTER_MEAL,
    durationOptions: [5, 7, 10, 14],
    defaultDuration: 7,
  },
  {
    id: "dp-7",
    label: "OD",
    morningDose: 1,
    afternoonDose: 0,
    nightDose: 0,
    dosageNotation: "OD",
    timing: MealTiming.EMPTY_STOMACH,
    durationOptions: [7, 14, 30],
    defaultDuration: 14,
  },
  {
    id: "dp-8",
    label: "HS",
    morningDose: 0,
    afternoonDose: 0,
    nightDose: 1,
    dosageNotation: "HS",
    timing: MealTiming.BEDTIME,
    durationOptions: [7, 14, 30],
    defaultDuration: 30,
  },
];

// ─── TEMPLATES ────────────────────────────────────────────────────────────────

export const PRESCRIPTION_TEMPLATES: PrescriptionTemplate[] = [
  {
    id: "t-001",
    name: "Viral Fever – Adult",
    diagnosis: ["Viral fever", "Upper respiratory infection"],
    usageCount: 23,
  },
  {
    id: "t-002",
    name: "Hypertension Follow-up",
    diagnosis: ["Essential hypertension"],
    usageCount: 41,
  },
  {
    id: "t-003",
    name: "Type 2 DM Review",
    diagnosis: ["Type 2 diabetes mellitus"],
    usageCount: 38,
  },
  {
    id: "t-004",
    name: "Acute Gastroenteritis",
    diagnosis: ["Acute gastroenteritis", "Dehydration"],
    usageCount: 19,
  },
  {
    id: "t-005",
    name: "Seasonal Allergy",
    diagnosis: ["Allergic rhinitis", "Bronchial asthma"],
    usageCount: 15,
  },
];

// ─── QUERY KEYS ───────────────────────────────────────────────────────────────

export const QUERY_KEYS = {
  medicines: {
    all: ["medicines"] as const,
    list: (filters?: Record<string, unknown>) =>
      ["medicines", "list", filters] as const,
    favorites: () => ["medicines", "favorites"] as const,
    recents: () => ["medicines", "recents"] as const,
    search: (q: string) => ["medicines", "search", q] as const,
    detail: (id: string) => ["medicines", id] as const,
  },
  prescriptions: {
    all: ["prescriptions"] as const,
    list: () => ["prescriptions", "list"] as const,
    draft: (rxNumber: string) => ["prescriptions", "draft", rxNumber] as const,
    detail: (id: string) => ["prescriptions", id] as const,
  },
  templates: {
    all: ["templates"] as const,
    list: () => ["templates", "list"] as const,
  },
  patient: {
    detail: (id: string) => ["patient", id] as const,
  },
  doctor: {
    detail: (id: string) => ["doctor", id] as const,
  },
} as const;

// ─── AUTOSAVE ─────────────────────────────────────────────────────────────────

export const AUTOSAVE_DEBOUNCE_MS = 2000;
export const DRAFT_STORAGE_KEY = "drnexora:prescription:draft";

// ─── UI ───────────────────────────────────────────────────────────────────────

export const RECENT_MEDICINES_LIMIT = 10;
export const SEARCH_DEBOUNCE_MS = 300;
