import { create } from "zustand";
import { subscribeWithSelector, devtools, persist } from "zustand/middleware";
import {
  PrescriptionStatus,
  MealTiming,
  type PrescriptionItem,
  type ConsultationDraft,
  type Medicine,
  type DosagePreset,
  type MainTab,
  type MedicineTab,
} from "../types";
import { DOSAGE_PRESETS, DRAFT_STORAGE_KEY } from "../constants";
import { generateRxNumber } from "../utils";

// ─── SLICE TYPES ──────────────────────────────────────────────────────────────

interface DraftSlice {
  rxNumber: string;
  rxStatus: PrescriptionStatus;
  finalized: boolean;
  lastSavedAt: string | null;
  isDirty: boolean;
  serverId: string | null;   // server-assigned prescription ID (set after first save)
}

interface ConsultationSlice extends ConsultationDraft {}

interface ItemsSlice {
  items: PrescriptionItem[];
}

interface UISlice {
  activeTab: MainTab;
  medicineTab: MedicineTab;
  searchQuery: string;
  showTemplates: boolean;
}

// ─── ACTIONS ─────────────────────────────────────────────────────────────────

interface DraftActions {
  setRxStatus: (status: PrescriptionStatus) => void;
  setFinalized: (finalized: boolean) => void;
  setServerId: (id: string) => void;
  markSaved: () => void;
  markDirty: () => void;
  resetDraft: () => void;
}

interface ConsultationActions {
  setComplaints: (complaints: string) => void;
  setDiagnosis: (diagnosis: string[]) => void;
  addDiagnosis: () => void;
  removeDiagnosis: (index: number) => void;
  updateDiagnosis: (index: number, value: string) => void;
  setAdvice: (advice: string) => void;
  setFollowUpDate: (date: string) => void;
  setFollowUpNotes: (notes: string) => void;
  applyTemplate: (diagnosis: string[]) => void;
}

interface ItemsActions {
  addMedicine: (medicine: Medicine) => void;
  removeItem: (id: string) => void;
  updateItemPreset: (id: string, preset: DosagePreset) => void;
  updateItemDuration: (id: string, days: number) => void;
  updateItemTiming: (id: string, timing: MealTiming) => void;
  updateItemInstructions: (id: string, instructions: string) => void;
  clearItems: () => void;
  reorderItems: (fromIndex: number, toIndex: number) => void;
}

interface UIActions {
  setActiveTab: (tab: MainTab) => void;
  setMedicineTab: (tab: MedicineTab) => void;
  setSearchQuery: (query: string) => void;
  setShowTemplates: (show: boolean) => void;
  toggleTemplates: () => void;
}

// ─── FULL STORE TYPE ──────────────────────────────────────────────────────────

type PrescriptionStore = DraftSlice &
  ConsultationSlice &
  ItemsSlice &
  UISlice &
  DraftActions &
  ConsultationActions &
  ItemsActions &
  UIActions;

// ─── INITIAL STATES ───────────────────────────────────────────────────────────

const initialDraft: DraftSlice = {
  rxNumber: generateRxNumber(),
  rxStatus: PrescriptionStatus.DRAFT,
  finalized: false,
  lastSavedAt: null,
  isDirty: false,
  serverId: null,
};

const initialConsultation: ConsultationSlice = {
  complaints: "",
  diagnosis: [""],
  advice: "",
  followUpDate: "",
  followUpNotes: "",
};

const initialItems: ItemsSlice = {
  items: [],
};

const initialUI: UISlice = {
  activeTab: "consultation",
  medicineTab: "favorites",
  searchQuery: "",
  showTemplates: false,
};

// ─── STORE ────────────────────────────────────────────────────────────────────

export const usePrescriptionStore = create<PrescriptionStore>()(
  devtools(
    subscribeWithSelector(
      persist(
        (set, get) => ({
          // ── State ──
          ...initialDraft,
          ...initialConsultation,
          ...initialItems,
          ...initialUI,

          // ── Draft Actions ──
          setRxStatus: (status) =>
            set({ rxStatus: status, isDirty: true }, false, "setRxStatus"),

          setFinalized: (finalized) =>
            set({ finalized }, false, "setFinalized"),

          setServerId: (id) =>
            set({ serverId: id }, false, "setServerId"),

          markSaved: () =>
            set(
              { isDirty: false, lastSavedAt: new Date().toISOString() },
              false,
              "markSaved"
            ),

          markDirty: () => set({ isDirty: true }, false, "markDirty"),

          resetDraft: () =>
            set(
              {
                ...initialDraft,
                rxNumber: generateRxNumber(),
                ...initialConsultation,
                ...initialItems,
              },
              false,
              "resetDraft"
            ),

          // ── Consultation Actions ──
          setComplaints: (complaints) =>
            set({ complaints, isDirty: true }, false, "setComplaints"),

          setDiagnosis: (diagnosis) =>
            set({ diagnosis, isDirty: true }, false, "setDiagnosis"),

          addDiagnosis: () =>
            set(
              (state) => ({ diagnosis: [...state.diagnosis, ""], isDirty: true }),
              false,
              "addDiagnosis"
            ),

          removeDiagnosis: (index) =>
            set(
              (state) => ({
                diagnosis: state.diagnosis.filter((_, i) => i !== index),
                isDirty: true,
              }),
              false,
              "removeDiagnosis"
            ),

          updateDiagnosis: (index, value) =>
            set(
              (state) => {
                const next = [...state.diagnosis];
                next[index] = value;
                return { diagnosis: next, isDirty: true };
              },
              false,
              "updateDiagnosis"
            ),

          setAdvice: (advice) =>
            set({ advice, isDirty: true }, false, "setAdvice"),

          setFollowUpDate: (followUpDate) =>
            set({ followUpDate, isDirty: true }, false, "setFollowUpDate"),

          setFollowUpNotes: (followUpNotes) =>
            set({ followUpNotes, isDirty: true }, false, "setFollowUpNotes"),

          applyTemplate: (diagnosis) =>
            set({ diagnosis, isDirty: true, showTemplates: false }, false, "applyTemplate"),

          // ── Items Actions ──
          addMedicine: (medicine) => {
            const { items } = get();
            const alreadyAdded = items.some((i) => i.medicineId === medicine.id);
            if (alreadyAdded) return;

            const defaultPreset = DOSAGE_PRESETS[0];
            const newItem: PrescriptionItem = {
              id: crypto.randomUUID(),
              medicineId: medicine.id,
              medicineName: medicine.name,
              genericName: medicine.genericName,
              strength: medicine.strength,
              medicineType: medicine.type,
              route: medicine.route,
              selectedPreset: defaultPreset,
              durationDays: defaultPreset.defaultDuration,
              timing: defaultPreset.timing,
              instructions: "",
              sortOrder: items.length,
            };

            set(
              (state) => ({
                items: [...state.items, newItem],
                isDirty: true,
              }),
              false,
              "addMedicine"
            );
          },

          removeItem: (id) =>
            set(
              (state) => ({
                items: state.items.filter((i) => i.id !== id),
                isDirty: true,
              }),
              false,
              "removeItem"
            ),

          updateItemPreset: (id, preset) =>
            set(
              (state) => ({
                items: state.items.map((i) =>
                  i.id === id
                    ? {
                        ...i,
                        selectedPreset: preset,
                        durationDays: preset.defaultDuration,
                        timing: preset.timing,
                      }
                    : i
                ),
                isDirty: true,
              }),
              false,
              "updateItemPreset"
            ),

          updateItemDuration: (id, days) =>
            set(
              (state) => ({
                items: state.items.map((i) =>
                  i.id === id ? { ...i, durationDays: days } : i
                ),
                isDirty: true,
              }),
              false,
              "updateItemDuration"
            ),

          updateItemTiming: (id, timing) =>
            set(
              (state) => ({
                items: state.items.map((i) =>
                  i.id === id ? { ...i, timing } : i
                ),
                isDirty: true,
              }),
              false,
              "updateItemTiming"
            ),

          updateItemInstructions: (id, instructions) =>
            set(
              (state) => ({
                items: state.items.map((i) =>
                  i.id === id ? { ...i, instructions } : i
                ),
                isDirty: true,
              }),
              false,
              "updateItemInstructions"
            ),

          clearItems: () =>
            set({ items: [], isDirty: true }, false, "clearItems"),

          reorderItems: (fromIndex, toIndex) =>
            set(
              (state) => {
                const next = [...state.items];
                const [moved] = next.splice(fromIndex, 1);
                next.splice(toIndex, 0, moved);
                return {
                  items: next.map((item, i) => ({ ...item, sortOrder: i })),
                  isDirty: true,
                };
              },
              false,
              "reorderItems"
            ),

          // ── UI Actions ──
          setActiveTab: (tab) =>
            set({ activeTab: tab }, false, "setActiveTab"),

          setMedicineTab: (tab) =>
            set({ medicineTab: tab }, false, "setMedicineTab"),

          setSearchQuery: (searchQuery) =>
            set({ searchQuery }, false, "setSearchQuery"),

          setShowTemplates: (showTemplates) =>
            set({ showTemplates }, false, "setShowTemplates"),

          toggleTemplates: () =>
            set(
              (state) => ({ showTemplates: !state.showTemplates }),
              false,
              "toggleTemplates"
            ),
        }),
        {
          name: DRAFT_STORAGE_KEY,
          partialize: (state) => ({
            rxNumber: state.rxNumber,
            rxStatus: state.rxStatus,
            finalized: state.finalized,
            complaints: state.complaints,
            diagnosis: state.diagnosis,
            advice: state.advice,
            followUpDate: state.followUpDate,
            followUpNotes: state.followUpNotes,
            items: state.items,
            lastSavedAt: state.lastSavedAt,
            isDirty: state.isDirty,
          }),
        }
      )
    ),
    { name: "PrescriptionStore" }
  )
);

// ─── SELECTORS ────────────────────────────────────────────────────────────────

export const selectAddedMedicineIds = (state: PrescriptionStore): Set<string> =>
  new Set(state.items.map((i) => i.medicineId));

export const selectConsultationDraft = (
  state: PrescriptionStore
): ConsultationDraft => ({
  complaints: state.complaints,
  diagnosis: state.diagnosis,
  advice: state.advice,
  followUpDate: state.followUpDate,
  followUpNotes: state.followUpNotes,
});

export const selectValidItems = (state: PrescriptionStore): PrescriptionItem[] =>
  state.items.filter(
    (item) => item.selectedPreset !== null && item.durationDays > 0
  );
