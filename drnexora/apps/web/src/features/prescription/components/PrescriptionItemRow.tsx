import { useState } from "react";
import type { PrescriptionItem, DosagePreset, MealTiming } from "../../types";
import { DOSAGE_PRESETS, TIMING_LABELS } from "../../constants";
import { DosagePresetButton } from "./DosagePresetButton";
import { DurationChip } from "./DurationChip";

interface PrescriptionItemRowProps {
  item: PrescriptionItem;
  index: number;
  onRemove: (id: string) => void;
  onUpdatePreset: (id: string, preset: DosagePreset) => void;
  onUpdateDuration: (id: string, days: number) => void;
  onUpdateTiming: (id: string, timing: MealTiming) => void;
  onUpdateInstructions: (id: string, instructions: string) => void;
}

export function PrescriptionItemRow({
  item,
  index,
  onRemove,
  onUpdatePreset,
  onUpdateDuration,
  onUpdateTiming,
  onUpdateInstructions,
}: PrescriptionItemRowProps) {
  const [showInstructions, setShowInstructions] = useState(false);
  const [instructionVal, setInstructionVal] = useState(item.instructions);

  const handleInstructionBlur = () => {
    onUpdateInstructions(item.id, instructionVal);
  };

  return (
    <div
      style={{
        padding: "12px 16px",
        background: "rgba(15,23,42,0.5)",
        borderRadius: 12,
        border: "1px solid rgba(30,58,95,0.6)",
        marginBottom: 8,
      }}
    >
      {/* Header Row */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 10,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span
            style={{
              width: 24,
              height: 24,
              borderRadius: 6,
              background: "rgba(59,130,246,0.2)",
              color: "#93C5FD",
              fontSize: 11,
              fontWeight: 700,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {index + 1}
          </span>
          <div>
            <div
              style={{
                fontFamily: "'Syne', sans-serif",
                fontSize: 14,
                fontWeight: 700,
                color: "#F1F5F9",
              }}
            >
              {item.medicineName}{" "}
              <span
                style={{ color: "#64748B", fontWeight: 500, fontSize: 12 }}
              >
                {item.strength}
              </span>
            </div>
            <div style={{ fontSize: 11, color: "#64748B" }}>
              {item.genericName} · {item.medicineType}
            </div>
          </div>
        </div>
        <button
          onClick={() => onRemove(item.id)}
          style={{
            width: 28,
            height: 28,
            borderRadius: 8,
            background: "rgba(239,68,68,0.1)",
            border: "1px solid rgba(239,68,68,0.25)",
            color: "#EF4444",
            cursor: "pointer",
            fontSize: 14,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          ×
        </button>
      </div>

      {/* Dosage Presets */}
      <div
        style={{
          display: "flex",
          gap: 6,
          flexWrap: "wrap",
          marginBottom: 8,
        }}
      >
        {DOSAGE_PRESETS.map((preset) => (
          <DosagePresetButton
            key={preset.id}
            preset={preset}
            selected={item.selectedPreset?.id === preset.id}
            onClick={(p) => onUpdatePreset(item.id, p)}
          />
        ))}
      </div>

      {/* Duration + Timing Row */}
      {item.selectedPreset && (
        <div
          style={{
            display: "flex",
            gap: 8,
            flexWrap: "wrap",
            marginBottom: 8,
            alignItems: "center",
          }}
        >
          <span style={{ fontSize: 11, color: "#64748B", marginRight: 4 }}>
            Duration:
          </span>
          {item.selectedPreset.durationOptions.map((d) => (
            <DurationChip
              key={d}
              days={d}
              selected={item.durationDays === d}
              onClick={(days) => onUpdateDuration(item.id, days)}
            />
          ))}
          <select
            value={item.timing}
            onChange={(e) =>
              onUpdateTiming(item.id, e.target.value as MealTiming)
            }
            style={{
              marginLeft: 8,
              padding: "5px 10px",
              borderRadius: 8,
              background: "rgba(15,23,42,0.8)",
              border: "1px solid rgba(30,58,95,0.8)",
              color: "#94A3B8",
              fontSize: 12,
              cursor: "pointer",
            }}
          >
            {(Object.entries(TIMING_LABELS) as [MealTiming, string][]).map(
              ([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              )
            )}
          </select>
        </div>
      )}

      {/* Instructions Toggle */}
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <button
          onClick={() => setShowInstructions(!showInstructions)}
          style={{
            fontSize: 11,
            color: "#3B82F6",
            background: "none",
            border: "none",
            cursor: "pointer",
            padding: 0,
          }}
        >
          {showInstructions ? "▲ Hide" : "＋ Instructions"}
        </button>
        {item.durationDays > 0 && item.selectedPreset && (
          <span style={{ fontSize: 11.5, color: "#94A3B8", marginLeft: 8 }}>
            {item.selectedPreset.dosageNotation} · {item.durationDays} days ·{" "}
            {TIMING_LABELS[item.timing]}
          </span>
        )}
      </div>

      {/* Instructions Input */}
      {showInstructions && (
        <textarea
          value={instructionVal}
          onChange={(e) => setInstructionVal(e.target.value)}
          onBlur={handleInstructionBlur}
          placeholder="e.g. Take with warm water, avoid grapefruit..."
          rows={2}
          style={{
            marginTop: 8,
            width: "100%",
            padding: "7px 10px",
            background: "rgba(15,23,42,0.8)",
            border: "1px solid rgba(30,58,95,0.8)",
            borderRadius: 8,
            color: "#CBD5E1",
            fontSize: 12,
            resize: "none",
          }}
        />
      )}
    </div>
  );
}
