import { useNavigate } from "react-router-dom";
import { AppShell } from "../../../components/ui/AppShell";
import { useAuth } from "../../auth/hooks/useAuth";

export function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const isDoctor = user?.role === "DOCTOR";
  const isAdmin = user?.role === "CLINIC_ADMIN";
  const isReceptionist = user?.role === "RECEPTIONIST";

  return (
    <AppShell>
      <div style={{ padding: "32px", maxWidth: 1200 }}>
        {/* Header */}
        <div style={{ marginBottom: 32 }}>
          <h1 style={{
            margin: "0 0 6px",
            fontFamily: "'Syne', sans-serif",
            fontSize: 28, fontWeight: 800, color: "#F1F5F9",
          }}>
            Good morning, {user?.firstName} 👋
          </h1>
          <p style={{ margin: 0, color: "#475569", fontSize: 14 }}>
            {user?.clinic?.name} · {user?.role?.replace("_", " ")}
          </p>
        </div>

        {/* Quick actions */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 16, marginBottom: 32 }}>
          {(isDoctor || isAdmin || isReceptionist) && (
            <QuickCard
              icon="👤"
              title="New Patient"
              desc="Register a patient"
              color="#3B82F6"
              onClick={() => navigate("/patients")}
            />
          )}
          {(isDoctor) && (
            <QuickCard
              icon="📋"
              title="Start Consultation"
              desc="Select a patient to prescribe"
              color="#6366F1"
              onClick={() => navigate("/patients")}
            />
          )}
          {(isAdmin || isReceptionist) && (
            <QuickCard
              icon="📅"
              title="Appointments"
              desc="View today's schedule"
              color="#8B5CF6"
              onClick={() => navigate("/patients")}
            />
          )}
        </div>

        {/* Role-specific info card */}
        <div style={{
          background: "rgba(10,20,40,0.7)",
          border: "1px solid #1E3A5F",
          borderRadius: 16, padding: "24px",
        }}>
          <h3 style={{ margin: "0 0 16px", fontFamily: "'Syne',sans-serif", fontSize: 16, fontWeight: 700, color: "#F1F5F9" }}>
            Getting Started
          </h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {[
              isDoctor && { step: "1", text: "Go to Patients → Register or search for a patient" },
              isDoctor && { step: "2", text: "Click 'Start Consultation' next to a patient" },
              isDoctor && { step: "3", text: "Add medicines, diagnosis, and finalize the prescription" },
              (isAdmin || isReceptionist) && { step: "1", text: "Go to Patients → Register new patients" },
              (isAdmin || isReceptionist) && { step: "2", text: "Create appointments for patients with their doctor" },
              isAdmin && { step: "3", text: "Manage staff from Settings → Users" },
            ].filter(Boolean).map((item, i) => item && (
              <div key={i} style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                <div style={{
                  width: 24, height: 24, borderRadius: "50%",
                  background: "rgba(59,130,246,0.15)", border: "1px solid rgba(59,130,246,0.3)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 11, fontWeight: 700, color: "#93C5FD", flexShrink: 0,
                }}>
                  {item.step}
                </div>
                <p style={{ margin: 0, fontSize: 13, color: "#94A3B8", paddingTop: 3 }}>{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function QuickCard({ icon, title, desc, color, onClick }: {
  icon: string; title: string; desc: string; color: string; onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      style={{
        background: "rgba(10,20,40,0.7)", border: "1px solid #1E3A5F",
        borderRadius: 16, padding: "20px", cursor: "pointer", textAlign: "left",
        transition: "all 0.15s",
      }}
      onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = color; (e.currentTarget as HTMLButtonElement).style.background = "rgba(10,20,40,0.95)"; }}
      onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = "#1E3A5F"; (e.currentTarget as HTMLButtonElement).style.background = "rgba(10,20,40,0.7)"; }}
    >
      <div style={{ fontSize: 28, marginBottom: 12 }}>{icon}</div>
      <div style={{ fontSize: 14, fontWeight: 700, color: "#F1F5F9", marginBottom: 4, fontFamily: "'Syne',sans-serif" }}>{title}</div>
      <div style={{ fontSize: 12, color: "#475569" }}>{desc}</div>
    </button>
  );
}
