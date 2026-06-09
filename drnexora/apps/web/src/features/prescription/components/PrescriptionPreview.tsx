import type { Patient, Doctor, PrescriptionItem } from "../../types";
import { TIMING_LABELS } from "../../constants";
import { todayFormatted, formatDateIn, getValidPrescriptionItems } from "../../utils";

interface PrescriptionPreviewProps {
  rxNumber: string;
  patient: Patient;
  doctor: Doctor;
  items: PrescriptionItem[];
  diagnosis: string[];
  complaints: string;
  advice: string;
  followUpDate: string;
  followUpNotes: string;
}

export function PrescriptionPreview({
  rxNumber,
  patient,
  doctor,
  items,
  diagnosis,
  complaints,
  advice,
  followUpDate,
  followUpNotes,
}: PrescriptionPreviewProps) {
  const validItems = getValidPrescriptionItems(items);

  return (
    <div
      style={{
        background: "#fff",
        borderRadius: 12,
        overflow: "hidden",
        boxShadow: "0 4px 40px rgba(0,0,0,0.4)",
        fontFamily: "'DM Sans', sans-serif",
      }}
    >
      {/* Clinic Header */}
      <div
        style={{
          background: "linear-gradient(135deg, #0F172A 0%, #1E3A5F 100%)",
          padding: "18px 28px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
        }}
      >
        <div>
          <div
            style={{
              fontFamily: "'Syne', sans-serif",
              fontSize: 18,
              fontWeight: 800,
              color: "#F1F5F9",
              letterSpacing: "0.05em",
              marginBottom: 4,
            }}
          >
            {doctor.clinicName}
          </div>
          <div style={{ fontSize: 12, color: "#94A3B8", lineHeight: 1.5 }}>
            {doctor.clinicAddress}
          </div>
          <div style={{ fontSize: 12, color: "#94A3B8" }}>
            {doctor.clinicPhone}
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div
            style={{
              fontFamily: "'Syne', sans-serif",
              fontSize: 14,
              fontWeight: 700,
              color: "#F1F5F9",
            }}
          >
            {doctor.firstName} {doctor.lastName}
          </div>
          <div style={{ fontSize: 12, color: "#93C5FD" }}>
            {doctor.specialization}
          </div>
          <div style={{ fontSize: 11, color: "#64748B", marginTop: 2 }}>
            {doctor.qualifications.join(", ")}
          </div>
          <div style={{ fontSize: 10.5, color: "#475569" }}>
            Reg. {doctor.registrationNumber}
          </div>
        </div>
      </div>

      {/* Rx Header */}
      <div
        style={{
          padding: "14px 28px",
          borderBottom: "2px solid #E2E8F0",
          background: "#F8FAFC",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div>
          <span
            style={{
              fontFamily: "'Playfair Display', serif",
              fontSize: 22,
              fontWeight: 700,
              color: "#1E3A5F",
              fontStyle: "italic",
              marginRight: 8,
            }}
          >
            ℞
          </span>
          <span
            style={{
              fontFamily: "'Syne', sans-serif",
              fontSize: 13,
              fontWeight: 700,
              color: "#64748B",
              letterSpacing: "0.08em",
            }}
          >
            {rxNumber}
          </span>
        </div>
        <div style={{ textAlign: "right", fontSize: 12, color: "#64748B" }}>
          <div>
            Date: <strong>{todayFormatted()}</strong>
          </div>
        </div>
      </div>

      {/* Patient Info */}
      <div
        style={{
          padding: "12px 28px",
          background: "#F1F5F9",
          borderBottom: "1px solid #E2E8F0",
          display: "flex",
          gap: 32,
        }}
      >
        {(
          [
            ["Patient", `${patient.firstName} ${patient.lastName}`],
            [
              "Age / Sex",
              `${patient.age}Y / ${patient.gender === "MALE" ? "Male" : "Female"}`,
            ],
            ["UHID", patient.uhid],
            ["Blood Group", patient.bloodGroup.replace("_", "")],
          ] as [string, string][]
        ).map(([label, val]) => (
          <div key={label}>
            <div
              style={{
                fontSize: 10,
                color: "#94A3B8",
                textTransform: "uppercase",
                letterSpacing: "0.08em",
              }}
            >
              {label}
            </div>
            <div
              style={{ fontSize: 13, fontWeight: 600, color: "#1E293B" }}
            >
              {val}
            </div>
          </div>
        ))}
      </div>

      {/* Clinical Content */}
      <div style={{ padding: "16px 28px" }}>
        {complaints && (
          <div style={{ marginBottom: 12 }}>
            <div
              style={{
                fontSize: 10.5,
                color: "#94A3B8",
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                marginBottom: 4,
              }}
            >
              Chief Complaints
            </div>
            <div style={{ fontSize: 13, color: "#334155" }}>{complaints}</div>
          </div>
        )}

        {diagnosis.filter(Boolean).length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <div
              style={{
                fontSize: 10.5,
                color: "#94A3B8",
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                marginBottom: 6,
              }}
            >
              Diagnosis
            </div>
            {diagnosis.filter(Boolean).map((d, i) => (
              <span
                key={i}
                style={{
                  display: "inline-block",
                  margin: "0 6px 6px 0",
                  padding: "3px 12px",
                  background: "rgba(30,58,95,0.08)",
                  color: "#1E3A5F",
                  borderRadius: 20,
                  fontSize: 12.5,
                  fontWeight: 600,
                  border: "1px solid rgba(30,58,95,0.15)",
                }}
              >
                {d}
              </span>
            ))}
          </div>
        )}

        {/* Medicine Table */}
        {validItems.length > 0 && (
          <div>
            <div
              style={{
                fontSize: 10.5,
                color: "#94A3B8",
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                marginBottom: 8,
              }}
            >
              Medications
            </div>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ background: "#F1F5F9" }}>
                  {["#", "Medicine", "Dosage", "Duration", "Timing", "Instructions"].map(
                    (h) => (
                      <th
                        key={h}
                        style={{
                          padding: "7px 10px",
                          textAlign: "left",
                          fontSize: 10.5,
                          color: "#64748B",
                          fontWeight: 700,
                          textTransform: "uppercase",
                          letterSpacing: "0.06em",
                          borderBottom: "2px solid #CBD5E1",
                        }}
                      >
                        {h}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody>
                {validItems.map((item, i) => (
                  <tr
                    key={item.id}
                    style={{ borderBottom: "1px solid #F1F5F9" }}
                  >
                    <td
                      style={{
                        padding: "8px 10px",
                        fontSize: 12,
                        color: "#64748B",
                        fontWeight: 700,
                      }}
                    >
                      {i + 1}
                    </td>
                    <td style={{ padding: "8px 10px" }}>
                      <div
                        style={{
                          fontSize: 13,
                          fontWeight: 700,
                          color: "#1E293B",
                        }}
                      >
                        {item.medicineName} {item.strength}
                      </div>
                      <div style={{ fontSize: 11, color: "#94A3B8" }}>
                        {item.genericName}
                      </div>
                    </td>
                    <td
                      style={{
                        padding: "8px 10px",
                        fontSize: 13,
                        color: "#1E293B",
                        fontWeight: 600,
                      }}
                    >
                      {item.selectedPreset?.dosageNotation ?? "—"}
                    </td>
                    <td
                      style={{
                        padding: "8px 10px",
                        fontSize: 13,
                        color: "#1E293B",
                      }}
                    >
                      {item.durationDays ? `${item.durationDays} days` : "—"}
                    </td>
                    <td
                      style={{
                        padding: "8px 10px",
                        fontSize: 12,
                        color: "#64748B",
                      }}
                    >
                      {TIMING_LABELS[item.timing]}
                    </td>
                    <td
                      style={{
                        padding: "8px 10px",
                        fontSize: 11.5,
                        color: "#64748B",
                        fontStyle: "italic",
                      }}
                    >
                      {item.instructions || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {advice && (
          <div
            style={{
              marginTop: 16,
              padding: "10px 16px",
              background: "rgba(16,185,129,0.06)",
              borderLeft: "3px solid #10B981",
              borderRadius: "0 8px 8px 0",
            }}
          >
            <div
              style={{
                fontSize: 10.5,
                color: "#10B981",
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                marginBottom: 4,
              }}
            >
              Advice
            </div>
            <div style={{ fontSize: 12.5, color: "#334155" }}>{advice}</div>
          </div>
        )}

        {followUpDate && (
          <div
            style={{
              marginTop: 12,
              padding: "8px 16px",
              background: "rgba(59,130,246,0.06)",
              borderLeft: "3px solid #3B82F6",
              borderRadius: "0 8px 8px 0",
            }}
          >
            <span
              style={{ fontSize: 12.5, color: "#1D4ED8", fontWeight: 600 }}
            >
              Follow-up:{" "}
            </span>
            <span style={{ fontSize: 12.5, color: "#334155" }}>
              {formatDateIn(followUpDate)}
            </span>
            {followUpNotes && (
              <span style={{ fontSize: 12, color: "#64748B", marginLeft: 8 }}>
                — {followUpNotes}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <div
        style={{
          margin: "0 28px",
          borderTop: "1px dashed #CBD5E1",
          padding: "12px 0",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
        }}
      >
        <div style={{ fontSize: 10.5, color: "#94A3B8" }}>
          <div>This prescription is valid for 30 days from date of issue.</div>
          <div>RxID: {rxNumber} · Generated by Dr Nexora</div>
        </div>
        <div style={{ textAlign: "center" }}>
          <div
            style={{
              width: 80,
              borderTop: "1.5px solid #1E293B",
              marginBottom: 4,
            }}
          />
          <div
            style={{ fontSize: 11, color: "#334155", fontWeight: 600 }}
          >
            Dr. {doctor.lastName}
          </div>
          <div style={{ fontSize: 10, color: "#94A3B8" }}>Signature</div>
        </div>
      </div>
    </div>
  );
}
