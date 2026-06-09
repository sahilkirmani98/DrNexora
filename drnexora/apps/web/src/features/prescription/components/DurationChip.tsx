interface DurationChipProps {
  days: number;
  selected: boolean;
  onClick: (days: number) => void;
}

export function DurationChip({ days, selected, onClick }: DurationChipProps) {
  return (
    <button
      onClick={() => onClick(days)}
      style={{
        padding: "6px 12px",
        borderRadius: 8,
        cursor: "pointer",
        background: selected
          ? "rgba(16,185,129,0.2)"
          : "rgba(15,23,42,0.6)",
        border: selected
          ? "1.5px solid rgba(16,185,129,0.6)"
          : "1.5px solid rgba(30,58,95,0.6)",
        color: selected ? "#6EE7B7" : "#64748B",
        fontSize: 12,
        fontWeight: 600,
        transition: "all 0.1s ease",
      }}
    >
      {days}d
    </button>
  );
}
