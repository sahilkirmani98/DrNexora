import { PrescriptionStatus } from "../../types";
import { pluralize } from "../../utils";

const API_BASE = (import.meta.env?.VITE_API_URL as string | undefined) ?? "/api/v1";

interface StatusBarProps {
  rxNumber: string;
  rxStatus: PrescriptionStatus;
  itemCount: number;
  finalized: boolean;
  showTemplates: boolean;
  onToggleTemplates: () => void;
  onFinalize: () => void;
  isFinalizing: boolean;
  serverId?: string | null;
  accessToken?: string | null;
}

export function StatusBar({
  rxNumber,
  rxStatus,
  itemCount,
  finalized,
  showTemplates,
  onToggleTemplates,
  onFinalize,
  isFinalizing,
  serverId,
  accessToken,
}: StatusBarProps) {
  const isFinal = rxStatus === PrescriptionStatus.FINAL;

  function downloadPdf() {
    if (!serverId || !accessToken) return;
    // Open PDF in new tab — browser will prompt Save/Print
    const url = `${API_BASE}/prescriptions/${serverId}/pdf`;
    const a = document.createElement("a");
    a.href = url;
    a.target = "_blank";
    // Pass auth via a short-lived fetch + blob URL so the JWT is included
    fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } })
      .then((r) => r.blob())
      .then((blob) => {
        const blobUrl = URL.createObjectURL(blob);
        a.href = blobUrl;
        a.download = `Rx_${rxNumber}.pdf`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
      })
      .catch(() => {});
  }

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "8px 20px",
        background: "rgba(15,20,35,0.8)",
        borderBottom: "1px solid #0F2440",
      }}
    >
      <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
        <span
          style={{
            fontFamily: "'Syne', sans-serif",
            fontSize: 12,
            fontWeight: 700,
            color: "#475569",
            letterSpacing: "0.06em",
          }}
        >
          {rxNumber}
        </span>
        <span
          style={{
            padding: "2px 10px",
            borderRadius: 20,
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: "0.06em",
            background: isFinal
              ? "rgba(16,185,129,0.15)"
              : "rgba(245,158,11,0.15)",
            color: isFinal ? "#6EE7B7" : "#FCD34D",
            border: isFinal
              ? "1px solid rgba(16,185,129,0.4)"
              : "1px solid rgba(245,158,11,0.4)",
          }}
        >
          {rxStatus}
        </span>
        <span style={{ fontSize: 11.5, color: "#475569" }}>
          {itemCount} {pluralize(itemCount, "medicine", "medicines")}
        </span>
      </div>

      <div style={{ display: "flex", gap: 8 }}>
        {/* PDF Download — only shown after finalization */}
        {isFinal && serverId && (
          <button
            onClick={downloadPdf}
            title="Download prescription PDF"
            style={{
              padding: "6px 14px",
              borderRadius: 8,
              background: "rgba(16,185,129,0.12)",
              border: "1px solid rgba(16,185,129,0.35)",
              color: "#6EE7B7",
              fontSize: 12,
              fontWeight: 600,
              cursor: "pointer",
              transition: "all 0.15s",
              display: "flex",
              alignItems: "center",
              gap: 5,
            }}
          >
            ↓ PDF
          </button>
        )}

        <button
          onClick={onToggleTemplates}
          style={{
            padding: "6px 14px",
            borderRadius: 8,
            background: showTemplates
              ? "rgba(99,102,241,0.2)"
              : "rgba(15,23,42,0.8)",
            border: showTemplates
              ? "1px solid rgba(99,102,241,0.5)"
              : "1px solid rgba(30,58,95,0.8)",
            color: showTemplates ? "#A5B4FC" : "#64748B",
            fontSize: 12,
            fontWeight: 600,
            cursor: "pointer",
            transition: "all 0.15s",
          }}
        >
          ⊞ Templates
        </button>

        <button
          onClick={onFinalize}
          disabled={finalized || isFinalizing}
          style={{
            padding: "6px 18px",
            borderRadius: 8,
            background: finalized
              ? "rgba(16,185,129,0.15)"
              : "linear-gradient(135deg, #1D4ED8, #3B82F6)",
            border: finalized
              ? "1px solid rgba(16,185,129,0.4)"
              : "none",
            color: finalized ? "#6EE7B7" : "#fff",
            fontSize: 12,
            fontWeight: 700,
            cursor: finalized || isFinalizing ? "default" : "pointer",
            fontFamily: "'Syne', sans-serif",
            letterSpacing: "0.02em",
            opacity: isFinalizing ? 0.7 : 1,
          }}
        >
          {isFinalizing ? "Saving…" : finalized ? "✓ Finalized" : "Finalize & Print"}
        </button>
      </div>
    </div>
  );
}
