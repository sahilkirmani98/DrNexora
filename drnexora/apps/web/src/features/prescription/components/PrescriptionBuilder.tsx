import type { PrescriptionItem, ConsultationDraft, DosagePreset, MealTiming } from "../../types";
import { ClinicalSection } from "./ClinicalSection";
import { PrescriptionItemRow } from "./PrescriptionItemRow";

interface PrescriptionBuilderProps {
  consultation: ConsultationDraft;
  items: PrescriptionItem[];
  onComplaintsChange: (value: string) => void;
  onAdviceChange: (value: string) => void;
  onDiagnosisUpdate: (index: number, value: string) => void;
  onDiagnosisAdd: () => void;
  onDiagnosisRemove: (index: number) => void;
  onFollowUpDateChange: (value: string) => void;
  onFollowUpNotesChange: (value: string) => void;
  onRemoveItem: (id: string) => void;
  onUpdatePreset: (id: string, preset: DosagePreset) => void;
  onUpdateDuration: (id: string, days: number) => void;
  onUpdateTiming: (id: string, timing: MealTiming) => void;
  onUpdateInstructions: (id: string, instructions: string) => void;
  onClearItems: () => void;
}

export function PrescriptionBuilder({
  consultation,
  items,
  onComplaintsChange,
  onAdviceChange,
  onDiagnosisUpdate,
  onDiagnosisAdd,
  onDiagnosisRemove,
  onFollowUpDateChange,
  onFollowUpNotesChange,
  onRemoveItem,
  onUpdatePreset,
  onUpdateDuration,
  onUpdateTiming,
  onUpdateInstructions,
  onClearItems,
}: PrescriptionBuilderProps) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        borderRight: "1px solid #0F2440",
      }}
    >
      {/* Clinical Section */}
      <ClinicalSection
        consultation={consultation}
        onComplaintsChange={onComplaintsChange}
        onAdviceChange={onAdviceChange}
        onDiagnosisUpdate={onDiagnosisUpdate}
        onDiagnosisAdd={onDiagnosisAdd}
        onDiagnosisRemove={onDiagnosisRemove}
        onFollowUpDateChange={onFollowUpDateChange}
        onFollowUpNotesChange={onFollowUpNotesChange}
      />

      {/* Prescription Items List */}
      <div style={{ flex: 1, overflowY: "auto", padding: "16px 20px" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 12,
          }}
        >
          <span
            style={{
              fontFamily: "'Syne', sans-serif",
              fontSize: 13,
              fontWeight: 700,
              color: "#94A3B8",
              letterSpacing: "0.04em",
            }}
          >
            PRESCRIPTION{" "}
            <span style={{ color: "#3B82F6" }}>({items.length})</span>
          </span>
          {items.length > 0 && (
            <button
              onClick={onClearItems}
              style={{
                fontSize: 11,
                color: "#EF4444",
                background: "none",
                border: "none",
                cursor: "pointer",
              }}
            >
              Clear all
            </button>
          )}
        </div>

        {items.length === 0 ? (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              height: 200,
              color: "#1E3A5F",
              gap: 8,
            }}
          >
            <div style={{ fontSize: 40 }}>℞</div>
            <div
              style={{
                fontFamily: "'Playfair Display', serif",
                fontSize: 14,
                fontStyle: "italic",
                color: "#1E3A5F",
              }}
            >
              Select medicines from the panel →
            </div>
          </div>
        ) : (
          items.map((item, i) => (
            <PrescriptionItemRow
              key={item.id}
              item={item}
              index={i}
              onRemove={onRemoveItem}
              onUpdatePreset={onUpdatePreset}
              onUpdateDuration={onUpdateDuration}
              onUpdateTiming={onUpdateTiming}
              onUpdateInstructions={onUpdateInstructions}
            />
          ))
        )}
      </div>
    </div>
  );
}
