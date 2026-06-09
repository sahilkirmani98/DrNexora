import type { PrescriptionTemplate } from "../../types";

interface TemplatesDrawerProps {
  templates: PrescriptionTemplate[];
  onApply: (diagnosis: string[]) => void;
}

export function TemplatesDrawer({ templates, onApply }: TemplatesDrawerProps) {
  return (
    <div
      style={{
        background: "rgba(10,15,30,0.95)",
        borderBottom: "1px solid #0F2440",
        padding: "12px 20px",
      }}
    >
      <div
        style={{
          fontSize: 11,
          color: "#64748B",
          marginBottom: 8,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
        }}
      >
        Quick Templates
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {templates.map((template) => (
          <button
            key={template.id}
            onClick={() => onApply(template.diagnosis)}
            style={{
              padding: "7px 14px",
              borderRadius: 10,
              background: "rgba(15,23,42,0.8)",
              border: "1px solid rgba(30,58,95,0.8)",
              color: "#94A3B8",
              fontSize: 12.5,
              cursor: "pointer",
              transition: "all 0.12s",
            }}
          >
            <span style={{ fontWeight: 600, color: "#CBD5E1" }}>
              {template.name}
            </span>
            <span style={{ color: "#475569", marginLeft: 8 }}>
              ×{template.usageCount}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
