import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { AppShell } from "../../../components/ui/AppShell";
import { fetchPatients, createPatient, type Patient, type CreatePatientPayload } from "../services/patientsApi";
import { useAuth } from "../../auth/hooks/useAuth";

const GENDERS = ["MALE", "FEMALE", "OTHER"];
const BLOOD_GROUPS = ["A_POSITIVE","A_NEGATIVE","B_POSITIVE","B_NEGATIVE","AB_POSITIVE","AB_NEGATIVE","O_POSITIVE","O_NEGATIVE"];
const BG_LABEL: Record<string,string> = { A_POSITIVE:"A+", A_NEGATIVE:"A-", B_POSITIVE:"B+", B_NEGATIVE:"B-", AB_POSITIVE:"AB+", AB_NEGATIVE:"AB-", O_POSITIVE:"O+", O_NEGATIVE:"O-" };

export function PatientsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const canWrite = user && ["DOCTOR","CLINIC_ADMIN","RECEPTIONIST","NURSE"].includes(user.role);
  const canConsult = user?.role === "DOCTOR";

  const [patients, setPatients] = useState<Patient[]>([]);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [formError, setFormError] = useState<string|null>(null);
  const [saving, setSaving] = useState(false);

  // form state
  const [form, setForm] = useState<CreatePatientPayload>({
    firstName: "", lastName: "", gender: "MALE", bloodGroup: "O_POSITIVE",
    age: undefined, phone: "", allergies: [], chronicConditions: [],
  });
  const [allergyInput, setAllergyInput] = useState("");
  const [conditionInput, setConditionInput] = useState("");

  const load = useCallback(async (search: string) => {
    setLoading(true);
    try {
      const res = await fetchPatients(search || undefined);
      setPatients(res.patients);
      setTotal(res.total);
    } catch { /**/ } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => load(q), 300);
    return () => clearTimeout(t);
  }, [q, load]);

  const resetForm = () => {
    setForm({ firstName:"", lastName:"", gender:"MALE", bloodGroup:"O_POSITIVE", age:undefined, phone:"", allergies:[], chronicConditions:[] });
    setAllergyInput(""); setConditionInput(""); setFormError(null);
  };

  const handleCreate = async () => {
    if (!form.firstName.trim() || !form.lastName.trim()) { setFormError("First and last name are required"); return; }
    setSaving(true); setFormError(null);
    try {
      await createPatient({
        ...form,
        phone: form.phone?.trim() || undefined,
        allergies: form.allergies?.filter(Boolean),
        chronicConditions: form.chronicConditions?.filter(Boolean),
      });
      resetForm(); setShowForm(false); load(q);
    } catch(e) {
      setFormError(e instanceof Error ? e.message : "Failed to create patient");
    } finally { setSaving(false); }
  };

  const addTag = (type: "allergies"|"chronicConditions", val: string) => {
    if (!val.trim()) return;
    setForm(f => ({ ...f, [type]: [...(f[type] ?? []), val.trim()] }));
    if (type === "allergies") setAllergyInput("");
    else setConditionInput("");
  };
  const removeTag = (type: "allergies"|"chronicConditions", i: number) => {
    setForm(f => ({ ...f, [type]: (f[type] ?? []).filter((_,idx) => idx !== i) }));
  };

  const inputStyle = {
    width: "100%", boxSizing: "border-box" as const,
    background: "rgba(15,36,64,0.6)", border: "1px solid #1E3A5F",
    borderRadius: 8, padding: "10px 12px", color: "#F1F5F9", fontSize: 13, outline: "none",
  };

  const labelStyle = { display: "block" as const, fontSize: 11, fontWeight: 600 as const, color: "#64748B", marginBottom: 5, letterSpacing: "0.06em", textTransform: "uppercase" as const };

  return (
    <AppShell>
      <div style={{ padding: "28px 32px", maxWidth: 1100 }}>
        {/* Header */}
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:28 }}>
          <div>
            <h1 style={{ margin:"0 0 4px", fontFamily:"'Syne',sans-serif", fontSize:24, fontWeight:800, color:"#F1F5F9" }}>Patients</h1>
            <p style={{ margin:0, color:"#475569", fontSize:13 }}>{total} registered</p>
          </div>
          {canWrite && (
            <button onClick={() => { resetForm(); setShowForm(true); }} style={{
              padding:"10px 20px", borderRadius:10,
              background:"linear-gradient(135deg,#1D4ED8,#3B82F6)",
              border:"none", color:"#fff", fontSize:13, fontWeight:700, cursor:"pointer",
              fontFamily:"'Syne',sans-serif",
            }}>
              + New Patient
            </button>
          )}
        </div>

        {/* Search */}
        <input
          value={q} onChange={e => setQ(e.target.value)}
          placeholder="Search by name, phone, or UHID…"
          style={{ ...inputStyle, marginBottom:20, maxWidth:420, padding:"11px 14px", fontSize:14 }}
        />

        {/* Table */}
        <div style={{ background:"rgba(10,20,40,0.7)", border:"1px solid #1E3A5F", borderRadius:16, overflow:"hidden" }}>
          {/* Head */}
          <div style={{ display:"grid", gridTemplateColumns:"1.8fr 1fr 0.7fr 1fr 1.2fr auto", padding:"10px 20px", borderBottom:"1px solid #1E3A5F", gap:12 }}>
            {["Patient","UHID","Age / Sex","Contact","Conditions",""].map((h,i) => (
              <div key={i} style={{ fontSize:10.5, fontWeight:700, color:"#475569", letterSpacing:"0.07em", textTransform:"uppercase" }}>{h}</div>
            ))}
          </div>

          {loading ? (
            <div style={{ padding:"40px", textAlign:"center", color:"#475569" }}>Loading…</div>
          ) : patients.length === 0 ? (
            <div style={{ padding:"48px", textAlign:"center" }}>
              <p style={{ color:"#334155", fontSize:15 }}>No patients found</p>
              {canWrite && <p style={{ color:"#475569", fontSize:13 }}>Click "+ New Patient" to register the first patient</p>}
            </div>
          ) : (
            patients.map((p, i) => (
              <div key={p.id} style={{
                display:"grid", gridTemplateColumns:"1.8fr 1fr 0.7fr 1fr 1.2fr auto",
                padding:"14px 20px", gap:12, alignItems:"center",
                borderBottom: i < patients.length-1 ? "1px solid #0F2440" : "none",
                transition:"background 0.1s",
              }}
              onMouseEnter={e => (e.currentTarget.style.background = "rgba(59,130,246,0.04)")}
              onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
              >
                <div>
                  <div style={{ fontWeight:600, color:"#F1F5F9", fontSize:14 }}>{p.firstName} {p.lastName}</div>
                  {p.allergies.length > 0 && (
                    <div style={{ fontSize:10.5, color:"#EF4444", marginTop:2 }}>⚠ {p.allergies.join(", ")}</div>
                  )}
                </div>
                <div style={{ fontSize:12, color:"#64748B", fontFamily:"monospace" }}>{p.uhid}</div>
                <div style={{ fontSize:12, color:"#94A3B8" }}>
                  {p.age != null ? `${p.age}y` : "—"} · {p.gender === "MALE" ? "M" : p.gender === "FEMALE" ? "F" : "O"}
                  <div style={{ fontSize:10.5, color:"#475569" }}>{BG_LABEL[p.bloodGroup] ?? p.bloodGroup}</div>
                </div>
                <div style={{ fontSize:12, color:"#64748B" }}>{p.phone ?? "—"}</div>
                <div style={{ display:"flex", flexWrap:"wrap" as const, gap:4 }}>
                  {p.chronicConditions.slice(0,2).map(c => (
                    <span key={c} style={{ fontSize:10.5, padding:"2px 7px", borderRadius:20, background:"rgba(245,158,11,0.1)", color:"#F59E0B", border:"1px solid rgba(245,158,11,0.2)" }}>{c}</span>
                  ))}
                  {p.chronicConditions.length > 2 && <span style={{ fontSize:10.5, color:"#475569" }}>+{p.chronicConditions.length-2}</span>}
                </div>
                <div style={{ display:"flex", gap:6 }}>
                  {canConsult && (
                    <button onClick={() => navigate(`/consultation/${p.id}`)} style={{
                      padding:"6px 12px", borderRadius:8,
                      background:"rgba(99,102,241,0.15)", border:"1px solid rgba(99,102,241,0.3)",
                      color:"#A5B4FC", fontSize:11.5, fontWeight:600, cursor:"pointer",
                      whiteSpace:"nowrap" as const,
                    }}>
                      Consult
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* New Patient Modal */}
        {showForm && (
          <div style={{
            position:"fixed", inset:0, background:"rgba(0,0,0,0.7)", zIndex:200,
            display:"flex", alignItems:"center", justifyContent:"center", padding:24,
          }}
          onClick={e => { if (e.target === e.currentTarget) { setShowForm(false); resetForm(); } }}
          >
            <div style={{
              background:"#0A1428", border:"1px solid #1E3A5F", borderRadius:20,
              padding:"32px", width:"100%", maxWidth:520, maxHeight:"90vh", overflowY:"auto" as const,
              boxShadow:"0 24px 80px rgba(0,0,0,0.7)",
            }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:24 }}>
                <h2 style={{ margin:0, fontFamily:"'Syne',sans-serif", fontSize:18, fontWeight:800, color:"#F1F5F9" }}>Register New Patient</h2>
                <button onClick={() => { setShowForm(false); resetForm(); }} style={{ background:"none", border:"none", color:"#475569", fontSize:20, cursor:"pointer" }}>✕</button>
              </div>

              {formError && (
                <div style={{ marginBottom:16, padding:"10px 14px", borderRadius:8, background:"rgba(239,68,68,0.1)", border:"1px solid rgba(239,68,68,0.3)", color:"#FCA5A5", fontSize:13 }}>
                  {formError}
                </div>
              )}

              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 }}>
                <div>
                  <label style={labelStyle}>First Name *</label>
                  <input style={inputStyle} value={form.firstName} onChange={e => setForm(f => ({...f, firstName:e.target.value}))} placeholder="Rahul" />
                </div>
                <div>
                  <label style={labelStyle}>Last Name *</label>
                  <input style={inputStyle} value={form.lastName} onChange={e => setForm(f => ({...f, lastName:e.target.value}))} placeholder="Sharma" />
                </div>
                <div>
                  <label style={labelStyle}>Gender *</label>
                  <select style={inputStyle} value={form.gender} onChange={e => setForm(f => ({...f, gender:e.target.value}))}>
                    {GENDERS.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Blood Group *</label>
                  <select style={inputStyle} value={form.bloodGroup} onChange={e => setForm(f => ({...f, bloodGroup:e.target.value}))}>
                    {BLOOD_GROUPS.map(bg => <option key={bg} value={bg}>{BG_LABEL[bg]}</option>)}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Age</label>
                  <input style={inputStyle} type="number" min={0} max={150} value={form.age ?? ""} onChange={e => setForm(f => ({...f, age:e.target.value ? parseInt(e.target.value) : undefined}))} placeholder="35" />
                </div>
                <div>
                  <label style={labelStyle}>Phone</label>
                  <input style={inputStyle} value={form.phone ?? ""} onChange={e => setForm(f => ({...f, phone:e.target.value}))} placeholder="9876543210" />
                </div>
              </div>

              {/* Allergies */}
              <div style={{ marginTop:16 }}>
                <label style={labelStyle}>Allergies</label>
                <div style={{ display:"flex", gap:6, marginBottom:6 }}>
                  <input style={{...inputStyle, flex:1}} value={allergyInput} onChange={e => setAllergyInput(e.target.value)} onKeyDown={e => e.key==="Enter" && addTag("allergies", allergyInput)} placeholder="e.g. Penicillin" />
                  <button onClick={() => addTag("allergies", allergyInput)} style={{ padding:"10px 14px", borderRadius:8, background:"rgba(59,130,246,0.15)", border:"1px solid rgba(59,130,246,0.3)", color:"#93C5FD", cursor:"pointer", fontSize:13 }}>Add</button>
                </div>
                <div style={{ display:"flex", flexWrap:"wrap" as const, gap:6 }}>
                  {form.allergies?.map((a,i) => (
                    <span key={i} style={{ fontSize:12, padding:"3px 10px", borderRadius:20, background:"rgba(239,68,68,0.1)", color:"#FCA5A5", border:"1px solid rgba(239,68,68,0.2)", cursor:"pointer" }} onClick={() => removeTag("allergies",i)}>
                      {a} ✕
                    </span>
                  ))}
                </div>
              </div>

              {/* Chronic conditions */}
              <div style={{ marginTop:14 }}>
                <label style={labelStyle}>Chronic Conditions</label>
                <div style={{ display:"flex", gap:6, marginBottom:6 }}>
                  <input style={{...inputStyle, flex:1}} value={conditionInput} onChange={e => setConditionInput(e.target.value)} onKeyDown={e => e.key==="Enter" && addTag("chronicConditions", conditionInput)} placeholder="e.g. Diabetes" />
                  <button onClick={() => addTag("chronicConditions", conditionInput)} style={{ padding:"10px 14px", borderRadius:8, background:"rgba(59,130,246,0.15)", border:"1px solid rgba(59,130,246,0.3)", color:"#93C5FD", cursor:"pointer", fontSize:13 }}>Add</button>
                </div>
                <div style={{ display:"flex", flexWrap:"wrap" as const, gap:6 }}>
                  {form.chronicConditions?.map((c,i) => (
                    <span key={i} style={{ fontSize:12, padding:"3px 10px", borderRadius:20, background:"rgba(245,158,11,0.1)", color:"#F59E0B", border:"1px solid rgba(245,158,11,0.2)", cursor:"pointer" }} onClick={() => removeTag("chronicConditions",i)}>
                      {c} ✕
                    </span>
                  ))}
                </div>
              </div>

              <div style={{ display:"flex", gap:10, marginTop:28 }}>
                <button onClick={handleCreate} disabled={saving} style={{
                  flex:1, padding:"13px", borderRadius:10,
                  background: saving ? "rgba(29,78,216,0.4)" : "linear-gradient(135deg,#1D4ED8,#3B82F6)",
                  border:"none", color: saving ? "#64748B" : "#fff", fontSize:14, fontWeight:700,
                  cursor: saving ? "wait" : "pointer", fontFamily:"'Syne',sans-serif",
                }}>
                  {saving ? "Registering…" : "Register Patient"}
                </button>
                <button onClick={() => { setShowForm(false); resetForm(); }} style={{
                  padding:"13px 20px", borderRadius:10,
                  background:"rgba(100,116,139,0.1)", border:"1px solid #1E3A5F",
                  color:"#64748B", fontSize:14, cursor:"pointer",
                }}>
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
