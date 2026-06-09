// src/features/reports/components/ReportsPage.tsx
import { useState, useEffect } from "react";
import { useAuthStore } from "../../auth/store/authStore";

const API = (import.meta.env?.VITE_API_URL as string | undefined) ?? "/api/v1";

interface DayStat  { day: string; count: number }
interface DocStat  { doctorId: string; name: string; count: number }
interface MedStat  { rank: number; medicineId: string | null; name: string; count: number }
interface Summary  { visitsToday: number; rxThisMonth: number; uniquePatients: number; activeQueue: number }

function StatCard({ label, value, color }: { label: string; value: number | string; color: string }) {
  return (
    <div style={{ background: "rgba(6,12,21,0.8)", border: `1px solid ${color}30`, borderRadius: 12, padding: "20px 24px" }}>
      <div style={{ fontSize: 28, fontWeight: 800, color }}>{value}</div>
      <div style={{ fontSize: 12, color: "#64748B", marginTop: 4 }}>{label}</div>
    </div>
  );
}

function SimpleBar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
        <span style={{ color: "#94A3B8" }}>{label}</span>
        <span style={{ color, fontWeight: 700 }}>{value}</span>
      </div>
      <div style={{ height: 6, background: "rgba(30,58,95,0.5)", borderRadius: 3, overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${pct}%`, background: color, borderRadius: 3, transition: "width 0.4s" }} />
      </div>
    </div>
  );
}

function SparkLine({ data, color }: { data: DayStat[]; color: string }) {
  if (!data.length) return <p style={{ color: "#64748B", fontSize: 12 }}>No data</p>;
  const max = Math.max(...data.map(d => d.count), 1);
  const H = 60, W = 280;
  const pts = data.map((d, i) => {
    const x = (i / (data.length - 1)) * W;
    const y = H - (d.count / max) * H;
    return `${x},${y}`;
  }).join(" ");

  return (
    <svg width={W} height={H + 10} style={{ overflow: "visible" }}>
      <polyline fill="none" stroke={color} strokeWidth={2} points={pts} />
      {data.map((d, i) => {
        const x = (i / (data.length - 1)) * W;
        const y = H - (d.count / max) * H;
        return <circle key={i} cx={x} cy={y} r={3} fill={color} />;
      })}
    </svg>
  );
}

export function ReportsPage() {
  const token = useAuthStore(s => s.accessToken);
  const [summary,  setSummary]  = useState<Summary | null>(null);
  const [perDay,   setPerDay]   = useState<DayStat[]>([]);
  const [perDoc,   setPerDoc]   = useState<DocStat[]>([]);
  const [topMeds,  setTopMeds]  = useState<MedStat[]>([]);
  const [days, setDays] = useState(30);

  const h = { Authorization: `Bearer ${token}` };

  useEffect(() => {
    if (!token) return;
    Promise.all([
      fetch(`${API}/reports/summary`,                 { headers: h }).then(r => r.json()),
      fetch(`${API}/reports/prescriptions-per-day?days=${days}`,    { headers: h }).then(r => r.json()),
      fetch(`${API}/reports/prescriptions-per-doctor?days=${days}`, { headers: h }).then(r => r.json()),
      fetch(`${API}/reports/top-medicines?days=${days}&limit=10`,   { headers: h }).then(r => r.json()),
    ]).then(([s, pd, pdc, tm]) => {
      setSummary(s);
      setPerDay(Array.isArray(pd) ? pd : []);
      setPerDoc(Array.isArray(pdc) ? pdc : []);
      setTopMeds(Array.isArray(tm) ? tm : []);
    }).catch(() => {});
  }, [token, days]);

  const maxDoc = Math.max(...perDoc.map(d => d.count), 1);
  const maxMed = Math.max(...topMeds.map(m => m.count), 1);

  return (
    <div style={{ padding: 28, fontFamily: "'DM Sans', system-ui, sans-serif", color: "#F1F5F9" }}>
      <div style={{ display: "flex", alignItems: "center", marginBottom: 24 }}>
        <div style={{ flex: 1 }}>
          <h1 style={{ fontSize: 22, fontWeight: 800, margin: 0 }}>
            <span style={{ color: "#3B82F6" }}>Analytics</span> & Reports
          </h1>
          <p style={{ color: "#64748B", fontSize: 13, margin: "4px 0 0" }}>
            Clinic performance metrics
          </p>
        </div>
        <select
          value={days}
          onChange={e => setDays(Number(e.target.value))}
          style={{ padding: "7px 12px", borderRadius: 7, background: "#0A1628", border: "1px solid #1E3A5F", color: "#F1F5F9", fontSize: 13 }}
        >
          {[7, 14, 30, 60, 90].map(d => <option key={d} value={d}>Last {d} days</option>)}
        </select>
      </div>

      {/* Summary cards */}
      {summary && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 28 }}>
          <StatCard label="Visits Today"       value={summary.visitsToday}     color="#3B82F6" />
          <StatCard label="Prescriptions (Mo)" value={summary.rxThisMonth}     color="#8B5CF6" />
          <StatCard label="Unique Patients"    value={summary.uniquePatients}  color="#22C55E" />
          <StatCard label="Active Queue"       value={summary.activeQueue}     color="#F59E0B" />
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 20, marginBottom: 20 }}>
        {/* Prescriptions per day */}
        <div style={{ background: "rgba(6,12,21,0.8)", border: "1px solid #1E3A5F", borderRadius: 12, padding: 20 }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 14 }}>Prescriptions per Day</h3>
          <SparkLine data={perDay} color="#3B82F6" />
          {perDay.length > 0 && (
            <div style={{ marginTop: 8, display: "flex", justifyContent: "space-between", fontSize: 11, color: "#475569" }}>
              <span>{perDay[0]?.day}</span>
              <span>{perDay[perDay.length - 1]?.day}</span>
            </div>
          )}
        </div>

        {/* Per doctor */}
        <div style={{ background: "rgba(6,12,21,0.8)", border: "1px solid #1E3A5F", borderRadius: 12, padding: 20 }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 14 }}>By Doctor</h3>
          {perDoc.length === 0
            ? <p style={{ color: "#64748B", fontSize: 12 }}>No data</p>
            : perDoc.map(d => (
              <SimpleBar key={d.doctorId} label={d.name} value={d.count} max={maxDoc} color="#8B5CF6" />
            ))}
        </div>
      </div>

      {/* Top medicines */}
      <div style={{ background: "rgba(6,12,21,0.8)", border: "1px solid #1E3A5F", borderRadius: 12, padding: 20 }}>
        <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 14 }}>Top Medicines Prescribed</h3>
        {topMeds.length === 0
          ? <p style={{ color: "#64748B", fontSize: 12 }}>No data</p>
          : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "0 24px" }}>
              {topMeds.map(m => (
                <SimpleBar key={m.rank} label={`#${m.rank} ${m.name}`} value={m.count} max={maxMed} color="#22C55E" />
              ))}
            </div>
          )}
      </div>
    </div>
  );
}
