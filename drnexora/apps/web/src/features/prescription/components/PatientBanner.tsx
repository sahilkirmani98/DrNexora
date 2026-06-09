import type { Patient } from "../../types";
import { formatBloodGroup, getPatientInitials } from "../../utils";

interface PatientBannerProps {
  patient: Patient;
}

export function PatientBanner({ patient }: PatientBannerProps) {
  const initials = getPatientInitials(patient.firstName, patient.lastName);
  const bloodGroup = formatBloodGroup(patient.bloodGroup);
  const genderLabel = patient.gender === "MALE" ? "M" : "F";

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 14,
        padding: "12px 20px",
        background: "linear-gradient(135deg, #0F172A 0%, #1E293B 100%)",
        borderBottom: "1px solid #1E3A5F",
      }}
    >
      {/* Avatar */}
      <div
        style={{
          width: 44,
          height: 44,
          borderRadius: 12,
          background: "linear-gradient(135deg, #1D4ED8, #3B82F6)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "'Playfair Display', serif",
          fontSize: 16,
          fontWeight: 700,
          color: "#fff",
          flexShrink: 0,
        }}
      >
        {initials}
      </div>

      {/* Info */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span
            style={{
              fontFamily: "'Syne', sans-serif",
              fontSize: 16,
              fontWeight: 700,
              color: "#F1F5F9",
              letterSpacing: "0.01em",
            }}
          >
            {patient.firstName} {patient.lastName}
          </span>
          <span
            style={{
              fontSize: 11,
              fontWeight: 600,
              padding: "2px 8px",
              background: "rgba(59,130,246,0.2)",
              color: "#93C5FD",
              borderRadius: 20,
              border: "1px solid rgba(59,130,246,0.3)",
            }}
          >
            {genderLabel} · {patient.age}y
          </span>
          <span
            style={{
              fontSize: 11,
              fontWeight: 500,
              padding: "2px 8px",
              background: "rgba(239,68,68,0.15)",
              color: "#FCA5A5",
              borderRadius: 20,
              border: "1px solid rgba(239,68,68,0.25)",
            }}
          >
            {bloodGroup}
          </span>
        </div>
        <div style={{ display: "flex", gap: 16, marginTop: 3 }}>
          <span style={{ fontSize: 11.5, color: "#64748B" }}>
            UHID: {patient.uhid}
          </span>
          {patient.chronicConditions.map((condition) => (
            <span
              key={condition}
              style={{
                fontSize: 11,
                color: "#F59E0B",
                background: "rgba(245,158,11,0.1)",
                padding: "1px 7px",
                borderRadius: 20,
              }}
            >
              ⚠ {condition}
            </span>
          ))}
        </div>
      </div>

      {/* Allergies */}
      {patient.allergies.length > 0 && (
        <div
          style={{
            background: "rgba(239,68,68,0.1)",
            border: "1px solid rgba(239,68,68,0.3)",
            borderRadius: 10,
            padding: "6px 12px",
            flexShrink: 0,
          }}
        >
          <div
            style={{
              fontSize: 10,
              color: "#EF4444",
              fontWeight: 700,
              marginBottom: 2,
              letterSpacing: "0.06em",
            }}
          >
            ALLERGIES
          </div>
          {patient.allergies.map((allergy) => (
            <div key={allergy} style={{ fontSize: 11.5, color: "#FCA5A5" }}>
              • {allergy}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
