import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { DrNexoraPrescriptionEngine } from "../../prescription/DrNexoraPrescriptionEngine";
import { useAuthStore } from "../../auth/store/authStore";
import type { Patient, Doctor } from "../../prescription/types";

const API_BASE = (import.meta.env?.VITE_API_URL as string | undefined) ?? "/api/v1";

function authHeaders() {
  const token = useAuthStore.getState().accessToken;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function ConsultationPage() {
  const { patientId } = useParams<{ patientId: string }>();
  const navigate = useNavigate();
  const user = useAuthStore(s => s.user);

  const [patient, setPatient] = useState<Patient | null>(null);
  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!patientId || !user) return;

    const load = async () => {
      try {
        const [patRes, meRes] = await Promise.all([
          fetch(`${API_BASE}/patients/${patientId}`, { headers: authHeaders() }),
          fetch(`${API_BASE}/auth/me`, { headers: authHeaders() }),
        ]);

        if (!patRes.ok) { setError("Patient not found"); return; }
        if (!meRes.ok) { setError("Failed to load doctor profile"); return; }

        const patData = await patRes.json() as Record<string, unknown>;
        const meData = await meRes.json() as Record<string, unknown>;

        const profile = meData["doctorProfile"] as Record<string, unknown> | null;
        const clinic = meData["clinic"] as Record<string, unknown> | null;

        setPatient({
          id: patData["id"] as string,
          uhid: patData["uhid"] as string,
          firstName: patData["firstName"] as string,
          lastName: patData["lastName"] as string,
          age: (patData["age"] as number) ?? 0,
          gender: patData["gender"] as Patient["gender"],
          phone: (patData["phone"] as string) ?? "",
          bloodGroup: patData["bloodGroup"] as Patient["bloodGroup"],
          allergies: (patData["allergies"] as string[]) ?? [],
          chronicConditions: (patData["chronicConditions"] as string[]) ?? [],
          currentMedications: (patData["currentMedications"] as string[]) ?? [],
        });

        setDoctor({
          id: meData["id"] as string,
          firstName: meData["firstName"] as string,
          lastName: `Dr. ${meData["lastName"] as string}`,
          specialization: (profile?.["specialization"] as string) ?? "General Physician",
          registrationNumber: (profile?.["registrationNumber"] as string) ?? "",
          qualifications: (profile?.["qualifications"] as string[]) ?? [],
          clinicName: (clinic?.["name"] as string) ?? "",
          clinicAddress: (clinic?.["address"] as string) ?? "",
          clinicPhone: (clinic?.["phone"] as string) ?? "",
        });
      } catch {
        setError("Failed to load consultation data");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [patientId, user]);

  if (loading) return (
    <div style={{ minHeight: "100vh", background: "#060C15", display: "flex", alignItems: "center", justifyContent: "center", color: "#475569", fontFamily: "'DM Sans',sans-serif", fontSize: 14 }}>
      Loading consultation…
    </div>
  );

  if (error || !patient || !doctor) return (
    <div style={{ minHeight: "100vh", background: "#060C15", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16, fontFamily: "'DM Sans',sans-serif" }}>
      <p style={{ color: "#EF4444", fontSize: 14 }}>{error ?? "Unknown error"}</p>
      <button onClick={() => navigate("/patients")} style={{ padding: "10px 20px", borderRadius: 10, background: "rgba(59,130,246,0.15)", border: "1px solid rgba(59,130,246,0.3)", color: "#93C5FD", cursor: "pointer", fontSize: 13 }}>
        ← Back to Patients
      </button>
    </div>
  );

  return <DrNexoraPrescriptionEngine patient={patient} doctor={doctor} />;
}
