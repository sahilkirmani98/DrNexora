// src/features/admin/components/ClinicAdminPage.tsx
import { useState, useEffect } from "react";
import { useAuthStore } from "../../auth/store/authStore";

const API = (import.meta.env?.VITE_API_URL as string | undefined) ?? "/api/v1";

// ── Types ──────────────────────────────────────────────────────────────────────

interface User {
  id: string; firstName: string; lastName: string;
  email: string; role: string; isActive: boolean;
}
interface Medicine {
  id: string; name: string; genericName?: string;
  strength?: string; type: string; isActive: boolean;
}

type Tab = "staff" | "medicines" | "settings";

// ── Helpers ───────────────────────────────────────────────────────────────────

function badge(active: boolean) {
  return {
    display: "inline-block", padding: "2px 8px", borderRadius: 4, fontSize: 11,
    fontWeight: 600, background: active ? "rgba(34,197,94,0.15)" : "rgba(239,68,68,0.12)",
    color: active ? "#22C55E" : "#F87171",
  } as const;
}

// ── Component ─────────────────────────────────────────────────────────────────

export function ClinicAdminPage() {
  const token = useAuthStore(s => s.accessToken);
  const [tab, setTab] = useState<Tab>("staff");

  // ── Staff ──────────────────────────────────────────────────────────────────
  const [staff, setStaff] = useState<User[]>([]);

  // ── Medicines ─────────────────────────────────────────────────────────────
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [showInactive, setShowInactive] = useState(false);
  const [medForm, setMedForm] = useState({ name: "", genericName: "", strength: "", type: "TABLET" });
  const [medSaving, setMedSaving] = useState(false);
  const [medMsg, setMedMsg] = useState("");

  const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };

  useEffect(() => {
    if (!token) return;
    if (tab === "staff") {
      fetch(`${API}/users`, { headers: { Authorization: `Bearer ${token}` } })
        .then(r => r.json()).then(d => d.data && setStaff(d.data)).catch(() => {});
    }
    if (tab === "medicines") {
      fetch(`${API}/admin/medicines?includeInactive=${showInactive}`, { headers: { Authorization: `Bearer ${token}` } })
        .then(r => r.json()).then(d => d.data && setMedicines(d.data)).catch(() => {});
    }
  }, [tab, token, showInactive]);

  async function toggleMedicineActive(med: Medicine) {
    await fetch(`${API}/admin/medicines/${med.id}`, {
      method: "PATCH", headers,
      body: JSON.stringify({ isActive: !med.isActive }),
    });
    setMedicines(m => m.map(x => x.id === med.id ? { ...x, isActive: !x.isActive } : x));
  }

  async function createMedicine(e: React.FormEvent) {
    e.preventDefault();
    if (!medForm.name.trim()) return;
    setMedSaving(true); setMedMsg("");
    try {
      const r = await fetch(`${API}/admin/medicines`, {
        method: "POST", headers, body: JSON.stringify(medForm),
      });
      const d = await r.json();
      if (d.success) {
        setMedicines(m => [d.data, ...m]);
        setMedForm({ name: "", genericName: "", strength: "", type: "TABLET" });
        setMedMsg("✓ Medicine added");
      } else { setMedMsg("Error saving"); }
    } catch { setMedMsg("Network error"); }
    setMedSaving(false);
  }

  const TAB_STYLE = (active: boolean) => ({
    padding: "8px 18px", border: "none", cursor: "pointer", fontSize: 13,
    fontWeight: active ? 700 : 400, borderRadius: "8px 8px 0 0",
    background: active ? "rgba(59,130,246,0.12)" : "transparent",
    color: active ? "#93C5FD" : "#64748B",
    borderBottom: active ? "2px solid #3B82F6" : "2px solid transparent",
  } as const);

  return (
    <div style={{ padding: 28, fontFamily: "'DM Sans', system-ui, sans-serif", color: "#F1F5F9" }}>
      <h1 style={{ fontSize: 22, fontWeight: 800, marginBottom: 4 }}>
        <span style={{ color: "#3B82F6" }}>Clinic</span> Admin Panel
      </h1>
      <p style={{ color: "#64748B", marginBottom: 24, fontSize: 13 }}>
        Manage staff, medicines, and clinic settings.
      </p>

      {/* Tabs */}
      <div style={{ display: "flex", borderBottom: "1px solid #1E3A5F", marginBottom: 24 }}>
        {(["staff", "medicines", "settings"] as Tab[]).map(t => (
          <button key={t} onClick={() => setTab(t)} style={TAB_STYLE(tab === t)}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {/* ── STAFF TAB ── */}
      {tab === "staff" && (
        <div>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Staff Members</h2>
          {staff.length === 0
            ? <p style={{ color: "#64748B", fontSize: 13 }}>No staff found.</p>
            : (
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid #1E3A5F" }}>
                    {["Name", "Email", "Role", "Status"].map(h => (
                      <th key={h} style={{ padding: "8px 12px", textAlign: "left", color: "#64748B", fontWeight: 600 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {staff.map(u => (
                    <tr key={u.id} style={{ borderBottom: "1px solid rgba(30,58,95,0.5)" }}>
                      <td style={{ padding: "10px 12px" }}>{u.firstName} {u.lastName}</td>
                      <td style={{ padding: "10px 12px", color: "#64748B" }}>{u.email}</td>
                      <td style={{ padding: "10px 12px" }}>
                        <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 4, background: "rgba(59,130,246,0.12)", color: "#93C5FD", fontWeight: 600 }}>
                          {u.role.replace("_", " ")}
                        </span>
                      </td>
                      <td style={{ padding: "10px 12px" }}>
                        <span style={badge(u.isActive)}>{u.isActive ? "Active" : "Inactive"}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
        </div>
      )}

      {/* ── MEDICINES TAB ── */}
      {tab === "medicines" && (
        <div>
          {/* Add form */}
          <div style={{ background: "rgba(6,12,21,0.8)", border: "1px solid #1E3A5F", borderRadius: 10, padding: 20, marginBottom: 24 }}>
            <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 14 }}>Add New Medicine</h3>
            <form onSubmit={createMedicine} style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr auto", gap: 10, alignItems: "end" }}>
              {[
                { label: "Name*", key: "name", placeholder: "e.g. Paracetamol" },
                { label: "Generic Name", key: "genericName", placeholder: "e.g. Acetaminophen" },
                { label: "Strength", key: "strength", placeholder: "e.g. 500mg" },
              ].map(({ label, key, placeholder }) => (
                <div key={key}>
                  <label style={{ fontSize: 11, color: "#64748B", display: "block", marginBottom: 4 }}>{label}</label>
                  <input
                    value={(medForm as Record<string, string>)[key]}
                    onChange={e => setMedForm(f => ({ ...f, [key]: e.target.value }))}
                    placeholder={placeholder}
                    style={{ width: "100%", boxSizing: "border-box", padding: "8px 10px", borderRadius: 6, background: "#030712", border: "1px solid #1E3A5F", color: "#F1F5F9", fontSize: 13 }}
                  />
                </div>
              ))}
              <div>
                <label style={{ fontSize: 11, color: "#64748B", display: "block", marginBottom: 4 }}>Type</label>
                <select
                  value={medForm.type}
                  onChange={e => setMedForm(f => ({ ...f, type: e.target.value }))}
                  style={{ width: "100%", padding: "8px 10px", borderRadius: 6, background: "#030712", border: "1px solid #1E3A5F", color: "#F1F5F9", fontSize: 13 }}
                >
                  {["TABLET","CAPSULE","SYRUP","INJECTION","CREAM","DROPS","INHALER","SUSPENSION","OTHER"].map(t => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </div>
              <button type="submit" disabled={medSaving} style={{ padding: "9px 18px", borderRadius: 6, background: "#1D4ED8", border: "none", color: "#fff", fontWeight: 700, cursor: "pointer", fontSize: 13, whiteSpace: "nowrap" }}>
                {medSaving ? "Saving…" : "+ Add"}
              </button>
            </form>
            {medMsg && <p style={{ color: medMsg.startsWith("✓") ? "#22C55E" : "#F87171", fontSize: 12, marginTop: 8 }}>{medMsg}</p>}
          </div>

          {/* Filter */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, flex: 1 }}>Medicine List</h3>
            <label style={{ fontSize: 12, color: "#64748B", display: "flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
              <input type="checkbox" checked={showInactive} onChange={e => setShowInactive(e.target.checked)} />
              Show inactive
            </label>
          </div>

          {medicines.length === 0
            ? <p style={{ color: "#64748B", fontSize: 13 }}>No medicines found.</p>
            : (
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid #1E3A5F" }}>
                    {["Name", "Generic", "Strength", "Type", "Status", "Action"].map(h => (
                      <th key={h} style={{ padding: "8px 12px", textAlign: "left", color: "#64748B", fontWeight: 600 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {medicines.map(m => (
                    <tr key={m.id} style={{ borderBottom: "1px solid rgba(30,58,95,0.4)", opacity: m.isActive ? 1 : 0.5 }}>
                      <td style={{ padding: "9px 12px", fontWeight: 600 }}>{m.name}</td>
                      <td style={{ padding: "9px 12px", color: "#94A3B8" }}>{m.genericName ?? "—"}</td>
                      <td style={{ padding: "9px 12px", color: "#94A3B8" }}>{m.strength ?? "—"}</td>
                      <td style={{ padding: "9px 12px" }}>
                        <span style={{ fontSize: 11, padding: "2px 7px", borderRadius: 4, background: "rgba(99,102,241,0.12)", color: "#A5B4FC" }}>{m.type}</span>
                      </td>
                      <td style={{ padding: "9px 12px" }}>
                        <span style={badge(m.isActive)}>{m.isActive ? "Active" : "Inactive"}</span>
                      </td>
                      <td style={{ padding: "9px 12px" }}>
                        <button
                          onClick={() => toggleMedicineActive(m)}
                          style={{ padding: "4px 12px", borderRadius: 5, border: "1px solid #1E3A5F", background: "transparent", color: m.isActive ? "#F87171" : "#22C55E", fontSize: 11, cursor: "pointer", fontWeight: 600 }}
                        >
                          {m.isActive ? "Deactivate" : "Activate"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
        </div>
      )}

      {/* ── SETTINGS TAB ── */}
      {tab === "settings" && (
        <div style={{ color: "#64748B", fontSize: 14 }}>
          <p>Clinic settings (name, address, logo, timezone) are managed via the Clinics API.</p>
          <p style={{ marginTop: 8 }}>Use <code style={{ background: "rgba(59,130,246,0.1)", padding: "2px 6px", borderRadius: 4, color: "#93C5FD" }}>PATCH /api/v1/clinics/:id</code> to update clinic details.</p>
        </div>
      )}
    </div>
  );
}
