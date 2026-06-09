import { useEffect } from "react";
import {
  usePrescriptionStore,
  selectAddedMedicineIds,
  selectConsultationDraft,
} from "../store";
import {
  useTemplatesQuery,
  usePrescriptionHistoryQuery,
} from "../services/queries";
import {
  useMedicinePanel,
  useFinalizePrescription,
  useSearchDebounce,
  useAutosave,
} from "../hooks";
import {
  TopNav,
  PatientBanner,
  StatusBar,
  TemplatesDrawer,
  PrescriptionBuilder,
  MedicinePanel,
  PrescriptionPreview,
  PrescriptionHistoryList,
} from "../components";
import type { Patient, Doctor, Medicine, DosagePreset, MealTiming } from "../types";
import { useAuthStore } from "../../auth/store/authStore";

interface DrNexoraPrescriptionEngineProps {
  patient: Patient;
  doctor: Doctor;
}

export function DrNexoraPrescriptionEngine({
  patient,
  doctor,
}: DrNexoraPrescriptionEngineProps) {
  // ── Store ──
  const activeTab = usePrescriptionStore((s) => s.activeTab);
  const medicineTab = usePrescriptionStore((s) => s.medicineTab);
  const searchQuery = usePrescriptionStore((s) => s.searchQuery);
  const showTemplates = usePrescriptionStore((s) => s.showTemplates);
  const rxNumber  = usePrescriptionStore((s) => s.rxNumber);
  const rxStatus  = usePrescriptionStore((s) => s.rxStatus);
  const finalized = usePrescriptionStore((s) => s.finalized);
  const items     = usePrescriptionStore((s) => s.items);
  const serverId  = usePrescriptionStore((s) => s.serverId);
  const accessToken = useAuthStore((s) => s.accessToken);
  const consultation = usePrescriptionStore(selectConsultationDraft);
  const addedIds = usePrescriptionStore(selectAddedMedicineIds);

  const setActiveTab = usePrescriptionStore((s) => s.setActiveTab);
  const setMedicineTab = usePrescriptionStore((s) => s.setMedicineTab);
  const setSearchQuery = usePrescriptionStore((s) => s.setSearchQuery);
  const toggleTemplates = usePrescriptionStore((s) => s.toggleTemplates);
  const applyTemplate = usePrescriptionStore((s) => s.applyTemplate);
  const addMedicine = usePrescriptionStore((s) => s.addMedicine);
  const removeItem = usePrescriptionStore((s) => s.removeItem);
  const updateItemPreset = usePrescriptionStore((s) => s.updateItemPreset);
  const updateItemDuration = usePrescriptionStore((s) => s.updateItemDuration);
  const updateItemTiming = usePrescriptionStore((s) => s.updateItemTiming);
  const updateItemInstructions = usePrescriptionStore((s) => s.updateItemInstructions);
  const clearItems = usePrescriptionStore((s) => s.clearItems);
  const setComplaints = usePrescriptionStore((s) => s.setComplaints);
  const setAdvice = usePrescriptionStore((s) => s.setAdvice);
  const updateDiagnosis = usePrescriptionStore((s) => s.updateDiagnosis);
  const addDiagnosis = usePrescriptionStore((s) => s.addDiagnosis);
  const removeDiagnosis = usePrescriptionStore((s) => s.removeDiagnosis);
  const setFollowUpDate = usePrescriptionStore((s) => s.setFollowUpDate);
  const setFollowUpNotes = usePrescriptionStore((s) => s.setFollowUpNotes);

  // ── Debounced Search ──
  const debouncedSearch = useSearchDebounce(searchQuery);

  // ── Medicine Panel ──
  const { medicines, isLoading: medicinesLoading } = useMedicinePanel({
    activeTab: medicineTab,
    searchQuery: debouncedSearch,
  });

  // ── Templates ──
  const { data: templatesData } = useTemplatesQuery();
  const templates = templatesData?.data ?? [];

  // ── History ──
  const { data: historyData, isLoading: historyLoading } =
    usePrescriptionHistoryQuery(patient.id, {
      enabled: activeTab === "history",
    });
  const historyEntries = historyData?.data ?? [];

  // ── Finalize ──
  const { finalize, isFinalizing } = useFinalizePrescription(
    patient.id,
    doctor.id
  );

  // ── Autosave ──
  useAutosave(patient.id, doctor.id);

  // ── Global Styles ──
  useEffect(() => {
    const style = document.createElement("style");
    style.textContent = `
      @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700;800&family=Playfair+Display:wght@400;600;700&family=DM+Sans:wght@300;400;500;600&display=swap');
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body { background: #060C15; }
      ::-webkit-scrollbar { width: 4px; height: 4px; }
      ::-webkit-scrollbar-track { background: transparent; }
      ::-webkit-scrollbar-thumb { background: #1E3A5F; border-radius: 4px; }
      input, select, textarea { outline: none; font-family: 'DM Sans', sans-serif; }
      button { font-family: 'DM Sans', sans-serif; }
    `;
    document.head.appendChild(style);
    return () => {
      document.head.removeChild(style);
    };
  }, []);

  const handleAddMedicine = (medicine: Medicine) => {
    addMedicine(medicine);
  };

  const handleUpdatePreset = (id: string, preset: DosagePreset) => {
    updateItemPreset(id, preset);
  };

  const handleUpdateTiming = (id: string, timing: MealTiming) => {
    updateItemTiming(id, timing);
  };

  return (
    <div
      style={{
        fontFamily: "'DM Sans', sans-serif",
        background: "#060C15",
        minHeight: "100vh",
        color: "#E2E8F0",
      }}
    >
      {/* Top Navigation */}
      <TopNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
        doctor={doctor}
      />

      {/* Patient Banner */}
      <PatientBanner patient={patient} />

      {/* Status Bar */}
      <StatusBar
        rxNumber={rxNumber}
        rxStatus={rxStatus}
        itemCount={items.length}
        finalized={finalized}
        showTemplates={showTemplates}
        onToggleTemplates={toggleTemplates}
        onFinalize={finalize}
        isFinalizing={isFinalizing}
        serverId={serverId}
        accessToken={accessToken}
      />

      {/* Templates Drawer */}
      {showTemplates && (
        <TemplatesDrawer templates={templates} onApply={applyTemplate} />
      )}

      {/* ── CONSULTATION TAB ── */}
      {activeTab === "consultation" && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 380px",
            height: "calc(100vh - 190px)",
            overflow: "hidden",
          }}
        >
          {/* Left: Builder */}
          <PrescriptionBuilder
            consultation={consultation}
            items={items}
            onComplaintsChange={setComplaints}
            onAdviceChange={setAdvice}
            onDiagnosisUpdate={updateDiagnosis}
            onDiagnosisAdd={addDiagnosis}
            onDiagnosisRemove={removeDiagnosis}
            onFollowUpDateChange={setFollowUpDate}
            onFollowUpNotesChange={setFollowUpNotes}
            onRemoveItem={removeItem}
            onUpdatePreset={handleUpdatePreset}
            onUpdateDuration={updateItemDuration}
            onUpdateTiming={handleUpdateTiming}
            onUpdateInstructions={updateItemInstructions}
            onClearItems={clearItems}
          />

          {/* Right: Medicine Panel */}
          <MedicinePanel
            activeTab={medicineTab}
            onTabChange={setMedicineTab}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            medicines={medicines}
            isLoading={medicinesLoading}
            addedIds={addedIds}
            onAddMedicine={handleAddMedicine}
          />
        </div>
      )}

      {/* ── PREVIEW TAB ── */}
      {activeTab === "preview" && (
        <div
          style={{
            padding: 24,
            overflowY: "auto",
            height: "calc(100vh - 160px)",
          }}
        >
          <div style={{ maxWidth: 820, margin: "0 auto" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 20,
              }}
            >
              <div>
                <h2
                  style={{
                    fontFamily: "'Syne', sans-serif",
                    fontSize: 18,
                    fontWeight: 700,
                    color: "#F1F5F9",
                  }}
                >
                  Prescription Preview
                </h2>
                <p
                  style={{ fontSize: 12.5, color: "#64748B", marginTop: 2 }}
                >
                  Review before printing or sharing
                </p>
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <button
                  onClick={() => setActiveTab("consultation")}
                  style={{
                    padding: "8px 18px",
                    borderRadius: 10,
                    background: "rgba(15,23,42,0.8)",
                    border: "1px solid rgba(30,58,95,0.8)",
                    color: "#94A3B8",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  ← Edit
                </button>
                <button
                  onClick={() => window.print()}
                  style={{
                    padding: "8px 20px",
                    borderRadius: 10,
                    background: "linear-gradient(135deg, #1D4ED8, #3B82F6)",
                    border: "none",
                    color: "#fff",
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: "pointer",
                    fontFamily: "'Syne', sans-serif",
                  }}
                >
                  🖨 Print
                </button>
                <button
                  style={{
                    padding: "8px 18px",
                    borderRadius: 10,
                    background: "rgba(16,185,129,0.15)",
                    border: "1px solid rgba(16,185,129,0.4)",
                    color: "#6EE7B7",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  ⬇ PDF
                </button>
                <button
                  style={{
                    padding: "8px 18px",
                    borderRadius: 10,
                    background: "rgba(99,102,241,0.15)",
                    border: "1px solid rgba(99,102,241,0.4)",
                    color: "#A5B4FC",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  ↗ Share
                </button>
              </div>
            </div>
            <PrescriptionPreview
              rxNumber={rxNumber}
              patient={patient}
              doctor={doctor}
              items={items}
              diagnosis={consultation.diagnosis}
              complaints={consultation.complaints}
              advice={consultation.advice}
              followUpDate={consultation.followUpDate}
              followUpNotes={consultation.followUpNotes}
            />
          </div>
        </div>
      )}

      {/* ── HISTORY TAB ── */}
      {activeTab === "history" && (
        <div
          style={{
            padding: 24,
            overflowY: "auto",
            height: "calc(100vh - 160px)",
          }}
        >
          <div style={{ maxWidth: 900, margin: "0 auto" }}>
            <h2
              style={{
                fontFamily: "'Syne', sans-serif",
                fontSize: 18,
                fontWeight: 700,
                color: "#F1F5F9",
                marginBottom: 20,
              }}
            >
              Prescription History
            </h2>
            <PrescriptionHistoryList
              entries={historyEntries}
              isLoading={historyLoading}
            />
          </div>
        </div>
      )}
    </div>
  );
}
