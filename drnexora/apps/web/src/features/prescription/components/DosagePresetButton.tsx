import type { DosagePreset } from "../../types";

interface DosagePresetButtonProps {
  preset: DosagePreset;
  selected: boolean;
  onClick: (preset: DosagePreset) => void;
}

export function DosagePresetButton({
  preset,
  selected,
  onClick,
}: DosagePresetButtonProps) {
  return (
    <button
      onClick={() => onClick(preset)}
      style={{
        padding: "8px 14px",
        borderRadius: 10,
        cursor: "pointer",
        background: selected
          ? "linear-gradient(135deg, #1D4ED8, #3B82F6)"
          : "rgba(15,23,42,0.7)",
        border: selected
          ? "1.5px solid #3B82F6"
          : "1.5px solid rgba(30,58,95,0.7)",
        color: selected ? "#fff" : "#94A3B8",
        fontFamily: "'Syne', sans-serif",
        fontSize: 13,
        fontWeight: 700,
        transition: "all 0.12s ease",
        whiteSpace: "nowrap",
      }}
    >
      {preset.label}
    </button>
  );
}
