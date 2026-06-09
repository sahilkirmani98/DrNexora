import type { Doctor, MainTab } from "../../types";
import { getPatientInitials } from "../../utils";

interface TopNavProps {
  activeTab: MainTab;
  onTabChange: (tab: MainTab) => void;
  doctor: Doctor;
}

const NAV_TABS: { key: MainTab; label: string }[] = [
  { key: "consultation", label: "Consultation" },
  { key: "preview", label: "Preview" },
  { key: "history", label: "History" },
];

export function TopNav({ activeTab, onTabChange, doctor }: TopNavProps) {
  const doctorInitials = getPatientInitials(
    doctor.firstName.replace("Dr. ", ""),
    doctor.lastName
  );

  return (
    <div
      style={{
        background: "rgba(6,12,21,0.95)",
        backdropFilter: "blur(20px)",
        borderBottom: "1px solid #0F2440",
        padding: "0 20px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        height: 56,
        position: "sticky",
        top: 0,
        zIndex: 100,
      }}
    >
      {/* Logo */}
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div
          style={{
            width: 32,
            height: 32,
            borderRadius: 8,
            background: "linear-gradient(135deg, #1D4ED8, #3B82F6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 16,
          }}
        >
          ⚕
        </div>
        <div>
          <span
            style={{
              fontFamily: "'Syne', sans-serif",
              fontSize: 15,
              fontWeight: 800,
              color: "#F1F5F9",
              letterSpacing: "0.05em",
            }}
          >
            DR
          </span>
          <span
            style={{
              fontFamily: "'Syne', sans-serif",
              fontSize: 15,
              fontWeight: 800,
              color: "#3B82F6",
              letterSpacing: "0.05em",
            }}
          >
            NEXORA
          </span>
        </div>
        <div
          style={{ width: 1, height: 24, background: "#1E3A5F", margin: "0 4px" }}
        />
        <div style={{ fontSize: 12.5, color: "#64748B" }}>
          Prescription Engine
        </div>
      </div>

      {/* Tab Navigation */}
      <div style={{ display: "flex", gap: 6 }}>
        {NAV_TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => onTabChange(tab.key)}
            style={{
              padding: "6px 16px",
              borderRadius: 8,
              background:
                activeTab === tab.key
                  ? "rgba(59,130,246,0.15)"
                  : "transparent",
              border:
                activeTab === tab.key
                  ? "1px solid rgba(59,130,246,0.4)"
                  : "1px solid transparent",
              color: activeTab === tab.key ? "#93C5FD" : "#64748B",
              fontSize: 12.5,
              fontWeight: 600,
              cursor: "pointer",
              transition: "all 0.15s",
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Doctor Info */}
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: "#94A3B8" }}>
            {doctor.firstName} {doctor.lastName}
          </div>
          <div style={{ fontSize: 10.5, color: "#475569" }}>
            {doctor.specialization}
          </div>
        </div>
        <div
          style={{
            width: 34,
            height: 34,
            borderRadius: 10,
            background: "linear-gradient(135deg, #1D4ED8, #6366F1)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 14,
            color: "#fff",
            fontWeight: 700,
          }}
        >
          {doctorInitials}
        </div>
      </div>
    </div>
  );
}
