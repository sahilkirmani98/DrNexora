import { PrescriptionStatus, type PrescriptionHistoryEntry } from "../../types";

interface PrescriptionHistoryListProps {
  entries: PrescriptionHistoryEntry[];
  isLoading: boolean;
}

export function PrescriptionHistoryList({
  entries,
  isLoading,
}: PrescriptionHistoryListProps) {
  if (isLoading) {
    return (
      <div
        style={{
          textAlign: "center",
          color: "#1E3A5F",
          marginTop: 40,
          fontSize: 13,
        }}
      >
        Loading history…
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {entries.map((rx) => {
        const isFinal = rx.status === PrescriptionStatus.FINAL;
        return (
          <div
            key={rx.rxNum}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "14px 20px",
              background: "rgba(15,23,42,0.6)",
              borderRadius: 12,
              border: "1px solid rgba(30,58,95,0.5)",
              transition: "all 0.15s",
              cursor: "pointer",
            }}
          >
            <div style={{ display: "flex", gap: 20, alignItems: "center" }}>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 10,
                  background: "rgba(30,58,95,0.5)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: "'Playfair Display', serif",
                  fontSize: 18,
                  color: "#3B82F6",
                  fontStyle: "italic",
                }}
              >
                ℞
              </div>
              <div>
                <div
                  style={{
                    fontFamily: "'Syne', sans-serif",
                    fontSize: 13,
                    fontWeight: 700,
                    color: "#CBD5E1",
                  }}
                >
                  {rx.rxNum}
                </div>
                <div style={{ fontSize: 12, color: "#475569", marginTop: 2 }}>
                  {rx.date}
                </div>
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                {rx.diagnosis.map((d) => (
                  <span
                    key={d}
                    style={{
                      fontSize: 11.5,
                      padding: "2px 10px",
                      background: "rgba(30,58,95,0.4)",
                      color: "#93C5FD",
                      borderRadius: 20,
                      border: "1px solid rgba(30,58,95,0.6)",
                    }}
                  >
                    {d}
                  </span>
                ))}
              </div>
            </div>

            <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
              <span style={{ fontSize: 12, color: "#64748B" }}>
                {rx.medicines} medicines
              </span>
              <span
                style={{
                  padding: "2px 10px",
                  borderRadius: 20,
                  fontSize: 11,
                  fontWeight: 700,
                  background: isFinal
                    ? "rgba(16,185,129,0.15)"
                    : "rgba(245,158,11,0.15)",
                  color: isFinal ? "#6EE7B7" : "#FCD34D",
                  border: isFinal
                    ? "1px solid rgba(16,185,129,0.3)"
                    : "1px solid rgba(245,158,11,0.3)",
                }}
              >
                {rx.status}
              </span>
              <button
                style={{
                  padding: "5px 14px",
                  borderRadius: 8,
                  background: "rgba(59,130,246,0.1)",
                  border: "1px solid rgba(59,130,246,0.3)",
                  color: "#93C5FD",
                  fontSize: 11.5,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                View
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
