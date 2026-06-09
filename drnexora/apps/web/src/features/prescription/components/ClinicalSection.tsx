import type { ConsultationDraft } from "../../types";

interface ClinicalSectionProps {
  consultation: ConsultationDraft;
  onComplaintsChange: (value: string) => void;
  onAdviceChange: (value: string) => void;
  onDiagnosisUpdate: (index: number, value: string) => void;
  onDiagnosisAdd: () => void;
  onDiagnosisRemove: (index: number) => void;
  onFollowUpDateChange: (value: string) => void;
  onFollowUpNotesChange: (value: string) => void;
}

const fieldStyle = {
  width: "100%",
  padding: "8px 12px",
  background: "rgba(15,23,42,0.8)",
  border: "1px solid rgba(30,58,95,0.8)",
  borderRadius: 10,
  color: "#CBD5E1",
  fontSize: 13,
  resize: "none" as const,
};

const labelStyle = {
  display: "block",
  fontSize: 10.5,
  color: "#64748B",
  textTransform: "uppercase" as const,
  letterSpacing: "0.08em",
  marginBottom: 6,
};

export function ClinicalSection({
  consultation,
  onComplaintsChange,
  onAdviceChange,
  onDiagnosisUpdate,
  onDiagnosisAdd,
  onDiagnosisRemove,
  onFollowUpDateChange,
  onFollowUpNotesChange,
}: ClinicalSectionProps) {
  return (
    <div
      style={{
        padding: "16px 20px",
        background: "rgba(6,12,21,0.8)",
        borderBottom: "1px solid #0F2440",
      }}
    >
      {/* Complaints + Advice */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 14,
          marginBottom: 14,
        }}
      >
        <div>
          <label style={labelStyle}>Chief Complaints</label>
          <textarea
            value={consultation.complaints}
            onChange={(e) => onComplaintsChange(e.target.value)}
            rows={2}
            placeholder="Fever 3 days, headache, body ache..."
            style={fieldStyle}
          />
        </div>
        <div>
          <label style={labelStyle}>Advice / Instructions</label>
          <textarea
            value={consultation.advice}
            onChange={(e) => onAdviceChange(e.target.value)}
            rows={2}
            placeholder="Rest, drink plenty of fluids, avoid cold..."
            style={fieldStyle}
          />
        </div>
      </div>

      {/* Diagnosis */}
      <div style={{ marginBottom: 12 }}>
        <label style={labelStyle}>Diagnosis</label>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {consultation.diagnosis.map((d, i) => (
            <div
              key={i}
              style={{ display: "flex", alignItems: "center", gap: 4 }}
            >
              <input
                value={d}
                onChange={(e) => onDiagnosisUpdate(i, e.target.value)}
                placeholder={`Diagnosis ${i + 1}`}
                style={{
                  padding: "6px 12px",
                  background: "rgba(15,23,42,0.8)",
                  border: "1px solid rgba(30,58,95,0.8)",
                  borderRadius: 8,
                  color: "#CBD5E1",
                  fontSize: 13,
                  width: 200,
                }}
              />
              {consultation.diagnosis.length > 1 && (
                <button
                  onClick={() => onDiagnosisRemove(i)}
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 6,
                    background: "rgba(239,68,68,0.1)",
                    border: "1px solid rgba(239,68,68,0.25)",
                    color: "#EF4444",
                    cursor: "pointer",
                    fontSize: 12,
                  }}
                >
                  ×
                </button>
              )}
            </div>
          ))}
          <button
            onClick={onDiagnosisAdd}
            style={{
              padding: "6px 12px",
              borderRadius: 8,
              background: "rgba(15,23,42,0.6)",
              border: "1px dashed rgba(30,58,95,0.8)",
              color: "#475569",
              fontSize: 12,
              cursor: "pointer",
            }}
          >
            + Add
          </button>
        </div>
      </div>

      {/* Follow-up */}
      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <div>
          <label style={labelStyle}>Follow-up Date</label>
          <input
            type="date"
            value={consultation.followUpDate}
            onChange={(e) => onFollowUpDateChange(e.target.value)}
            style={{
              padding: "6px 10px",
              background: "rgba(15,23,42,0.8)",
              border: "1px solid rgba(30,58,95,0.8)",
              borderRadius: 8,
              color: "#CBD5E1",
              fontSize: 12,
            }}
          />
        </div>
        {consultation.followUpDate && (
          <div style={{ flex: 1 }}>
            <label style={labelStyle}>Follow-up Notes</label>
            <input
              value={consultation.followUpNotes}
              onChange={(e) => onFollowUpNotesChange(e.target.value)}
              placeholder="Review BP, HbA1c, etc."
              style={{
                width: "100%",
                padding: "6px 12px",
                background: "rgba(15,23,42,0.8)",
                border: "1px solid rgba(30,58,95,0.8)",
                borderRadius: 8,
                color: "#CBD5E1",
                fontSize: 12,
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
