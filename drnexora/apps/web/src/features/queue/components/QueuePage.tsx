// src/features/queue/components/QueuePage.tsx
import { useState, useEffect, useCallback } from "react";
import { useAuthStore } from "../../auth/store/authStore";

const API = (import.meta.env?.VITE_API_URL as string | undefined) ?? "/api/v1";

interface QueueEntry {
  id: string; token: number; status: string; notes?: string;
  calledAt?: string; createdAt: string;
  patient: { id: string; uhid: string; firstName: string; lastName: string; phone?: string; age?: number; gender: string };
}
interface QueueStats { WAITING: number; CALLED: number; IN_PROGRESS: number; DONE: number; SKIPPED: number }

const STATUS_COLOR: Record<string, string> = {
  WAITING:     "#3B82F6",
  CALLED:      "#F59E0B",
  IN_PROGRESS: "#8B5CF6",
  DONE:        "#22C55E",
  SKIPPED:     "#64748B",
};

export function QueuePage() {
  const token = useAuthStore(s => s.accessToken);
  const [entries, setEntries] = useState<QueueEntry[]>([]);
  const [stats, setStats]     = useState<QueueStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg]         = useState("");

  const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };

  const load = useCallback(async () => {
    if (!token) return;
    const [q, s] = await Promise.all([
      fetch(`${API}/queue`,       { headers: { Authorization: `Bearer ${token}` } }).then(r => r.json()),
      fetch(`${API}/queue/stats`, { headers: { Authorization: `Bearer ${token}` } }).then(r => r.json()),
    ]);
    if (q.data) setEntries(q.data);
    if (s.WAITING !== undefined) setStats(s);
    setLoading(false);
  }, [token]);

  useEffect(() => { load(); }, [load]);

  async function callNext() {
    const r = await fetch(`${API}/queue/call-next`, { method: "POST", headers });
    const d = await r.json();
    if (d.token) { setMsg(`📢 Calling token #${d.token}`); load(); }
    else if (d.message) setMsg(d.message);
    setTimeout(() => setMsg(""), 3000);
  }

  async function callEntry(id: string, token_num: number) {
    await fetch(`${API}/queue/call-next?entryId=${id}`, { method: "POST", headers });
    setMsg(`📢 Calling token #${token_num}`);
    load(); setTimeout(() => setMsg(""), 3000);
  }

  async function updateStatus(id: string, status: string) {
    await fetch(`${API}/queue/${id}/status`, {
      method: "PATCH", headers, body: JSON.stringify({ status }),
    });
    load();
  }

  async function removeEntry(id: string) {
    if (!confirm("Remove this patient from the queue?")) return;
    await fetch(`${API}/queue/${id}`, { method: "DELETE", headers });
    load();
  }

  const waiting = entries.filter(e => e.status === "WAITING");

  return (
    <div style={{ padding: 28, fontFamily: "'DM Sans', system-ui, sans-serif", color: "#F1F5F9" }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", marginBottom: 24 }}>
        <div style={{ flex: 1 }}>
          <h1 style={{ fontSize: 22, fontWeight: 800, margin: 0 }}>
            <span style={{ color: "#3B82F6" }}>Walk-in</span> Queue
          </h1>
          <p style={{ color: "#64748B", fontSize: 13, margin: "4px 0 0" }}>Today's token-based queue</p>
        </div>
        <button
          onClick={callNext}
          disabled={waiting.length === 0}
          style={{
            padding: "10px 22px", borderRadius: 8, border: "none",
            background: waiting.length ? "#1D4ED8" : "#1E3A5F",
            color: waiting.length ? "#fff" : "#475569",
            fontWeight: 700, fontSize: 13, cursor: waiting.length ? "pointer" : "not-allowed",
          }}
        >
          📢 Call Next
        </button>
      </div>

      {msg && (
        <div style={{ background: "rgba(59,130,246,0.1)", border: "1px solid rgba(59,130,246,0.3)", borderRadius: 8, padding: "10px 16px", marginBottom: 16, fontSize: 13, color: "#93C5FD" }}>
          {msg}
        </div>
      )}

      {/* Stats */}
      {stats && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 12, marginBottom: 24 }}>
          {Object.entries(stats).map(([status, count]) => (
            <div key={status} style={{ background: "rgba(6,12,21,0.8)", border: `1px solid ${STATUS_COLOR[status]}30`, borderRadius: 10, padding: "12px 16px" }}>
              <div style={{ fontSize: 22, fontWeight: 800, color: STATUS_COLOR[status] }}>{count as number}</div>
              <div style={{ fontSize: 11, color: "#64748B", marginTop: 2 }}>{status.replace("_", " ")}</div>
            </div>
          ))}
        </div>
      )}

      {/* Queue list */}
      {loading
        ? <p style={{ color: "#64748B", fontSize: 13 }}>Loading…</p>
        : entries.length === 0
          ? (
            <div style={{ textAlign: "center", padding: "60px 0", color: "#475569" }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>🏥</div>
              <p style={{ fontSize: 14 }}>Queue is empty. Add patients to get started.</p>
            </div>
          )
          : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {entries.map(entry => (
                <div
                  key={entry.id}
                  style={{
                    background: "rgba(6,12,21,0.8)",
                    border: `1px solid ${STATUS_COLOR[entry.status]}25`,
                    borderLeft: `3px solid ${STATUS_COLOR[entry.status]}`,
                    borderRadius: 10, padding: "14px 18px",
                    display: "flex", alignItems: "center", gap: 16,
                  }}
                >
                  {/* Token badge */}
                  <div style={{
                    width: 44, height: 44, borderRadius: 10, flexShrink: 0,
                    background: `${STATUS_COLOR[entry.status]}18`,
                    border: `1px solid ${STATUS_COLOR[entry.status]}40`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 18, fontWeight: 800, color: STATUS_COLOR[entry.status],
                  }}>
                    {entry.token}
                  </div>

                  {/* Patient info */}
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>
                      {entry.patient.firstName} {entry.patient.lastName}
                    </div>
                    <div style={{ fontSize: 11, color: "#64748B" }}>
                      UHID: {entry.patient.uhid}
                      {entry.patient.age ? ` • ${entry.patient.age}y` : ""}
                      {" • "}{entry.patient.gender}
                      {entry.patient.phone ? ` • ${entry.patient.phone}` : ""}
                    </div>
                  </div>

                  {/* Status badge */}
                  <span style={{
                    fontSize: 11, padding: "3px 10px", borderRadius: 4, fontWeight: 700,
                    background: `${STATUS_COLOR[entry.status]}18`,
                    color: STATUS_COLOR[entry.status],
                  }}>
                    {entry.status.replace("_", " ")}
                  </span>

                  {/* Actions */}
                  <div style={{ display: "flex", gap: 6 }}>
                    {entry.status === "WAITING" && (
                      <>
                        <button onClick={() => callEntry(entry.id, entry.token)} style={actionBtn("#F59E0B")}>
                          📢 Call
                        </button>
                        <button onClick={() => removeEntry(entry.id)} style={actionBtn("#EF4444")}>
                          ✕
                        </button>
                      </>
                    )}
                    {entry.status === "CALLED" && (
                      <button onClick={() => updateStatus(entry.id, "IN_PROGRESS")} style={actionBtn("#8B5CF6")}>
                        Start
                      </button>
                    )}
                    {entry.status === "IN_PROGRESS" && (
                      <button onClick={() => updateStatus(entry.id, "DONE")} style={actionBtn("#22C55E")}>
                        ✓ Done
                      </button>
                    )}
                    {entry.status === "WAITING" && (
                      <button onClick={() => updateStatus(entry.id, "SKIPPED")} style={actionBtn("#64748B")}>
                        Skip
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
    </div>
  );
}

function actionBtn(color: string) {
  return {
    padding: "5px 12px", borderRadius: 6, border: `1px solid ${color}30`,
    background: `${color}12`, color, fontSize: 11, fontWeight: 700, cursor: "pointer",
  } as const;
}
