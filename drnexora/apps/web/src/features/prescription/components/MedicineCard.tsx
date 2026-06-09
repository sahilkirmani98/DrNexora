import { useState } from "react";
import type { Medicine } from "../../types";

interface MedicineCardProps {
  medicine: Medicine;
  onAdd: (medicine: Medicine) => void;
  added: boolean;
}

export function MedicineCard({ medicine, onAdd, added }: MedicineCardProps) {
  const [hovered, setHovered] = useState(false);

  return (
    <button
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={() => !added && onAdd(medicine)}
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-start",
        padding: "10px 12px",
        borderRadius: 12,
        background: added
          ? "rgba(16,185,129,0.12)"
          : hovered
          ? "rgba(59,130,246,0.08)"
          : "rgba(15,23,42,0.6)",
        border: added
          ? "1.5px solid rgba(16,185,129,0.5)"
          : hovered
          ? "1.5px solid rgba(59,130,246,0.4)"
          : "1.5px solid rgba(30,58,95,0.6)",
        cursor: added ? "default" : "pointer",
        transition: "all 0.15s ease",
        textAlign: "left",
        width: "100%",
        transform: hovered && !added ? "translateY(-1px)" : "none",
        boxShadow:
          hovered && !added ? "0 4px 20px rgba(0,0,0,0.3)" : "none",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          width: "100%",
          marginBottom: 4,
        }}
      >
        <span
          style={{
            fontSize: 12,
            fontFamily: "'Syne', sans-serif",
            fontWeight: 700,
            color: added ? "#6EE7B7" : "#E2E8F0",
            letterSpacing: "0.01em",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            maxWidth: "calc(100% - 22px)",
          }}
        >
          {medicine.name}
        </span>
        {added ? (
          <span style={{ fontSize: 14 }}>✓</span>
        ) : (
          <span
            style={{
              width: 18,
              height: 18,
              borderRadius: "50%",
              background: medicine.categoryColor,
              display: "inline-block",
              opacity: 0.9,
            }}
          />
        )}
      </div>
      <div style={{ fontSize: 11, color: "#64748B", marginBottom: 2 }}>
        {medicine.strength} · {medicine.type}
      </div>
      <div style={{ fontSize: 10.5, color: "#475569" }}>
        {medicine.genericName}
      </div>
    </button>
  );
}
