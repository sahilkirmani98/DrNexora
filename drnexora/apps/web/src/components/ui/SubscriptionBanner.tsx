import { useState, useEffect } from "react";
import { useAuthStore } from "../../features/auth/store/authStore";

interface SubStatus {
  status: string;
  daysRemaining: number;
  effectiveExpiryDate: string | null;
  paymentInfo: { upiId: string; amount: number; currency: string };
}

const API_BASE = (import.meta.env?.VITE_API_URL as string | undefined) ?? "/api/v1";

export function SubscriptionBanner() {
  const token = useAuthStore(s => s.accessToken);
  const [sub, setSub] = useState<SubStatus | null>(null);
  const [showPayment, setShowPayment] = useState(false);
  const [utr, setUtr] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!token) return;
    fetch(`${API_BASE}/subscription/status`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => r.ok ? r.json() as Promise<SubStatus> : null)
      .then(d => d && setSub(d))
      .catch(() => {});
  }, [token]);

  if (!sub) return null;

  const isTrial = sub.status === "TRIAL";
  const isExpired = sub.status === "EXPIRED" || sub.status === "SUSPENDED";
  const isOk = sub.status === "ACTIVE" && sub.daysRemaining > 7;
  if (isOk) return null;

  const urgentColor = isExpired ? "#EF4444" : sub.daysRemaining <= 3 ? "#F59E0B" : "#3B82F6";
  const bg = isExpired ? "rgba(239,68,68,0.08)" : "rgba(59,130,246,0.06)";
  const border = isExpired ? "rgba(239,68,68,0.25)" : "rgba(59,130,246,0.2)";

  const submitPayment = async () => {
    if (!utr.trim() || !token) return;
    setSubmitting(true);
    try {
      await fetch(`${API_BASE}/subscription/payment/submit`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ transactionId: utr.trim(), paymentDate: new Date().toISOString(), upiId: sub.paymentInfo.upiId }),
      });
      setSubmitted(true);
      setShowPayment(false);
    } catch { /**/ } finally { setSubmitting(false); }
  };

  return (
    <div style={{ margin: "8px", borderRadius: 10, background: bg, border: `1px solid ${border}`, padding: "10px 12px", fontSize: 12 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
        <span style={{ fontWeight: 700, color: urgentColor, letterSpacing: "0.05em", textTransform: "uppercase", fontSize: 10 }}>
          {isTrial ? "Free Trial" : isExpired ? "Expired" : "Renew Soon"}
        </span>
        <span style={{ color: urgentColor, fontWeight: 700 }}>
          {isExpired ? "Expired" : `${sub.daysRemaining}d left`}
        </span>
      </div>

      {submitted ? (
        <p style={{ color: "#22C55E", margin: 0, fontSize: 11 }}>✓ Payment submitted — awaiting verification</p>
      ) : (
        <>
          {!showPayment ? (
            <button onClick={() => setShowPayment(true)} style={{
              marginTop: 4, width: "100%", padding: "6px 0", borderRadius: 6,
              background: urgentColor, border: "none", color: "#fff", fontWeight: 700,
              fontSize: 11, cursor: "pointer",
            }}>
              Pay ₹{sub.paymentInfo.amount}/mo via UPI
            </button>
          ) : (
            <div style={{ marginTop: 6 }}>
              <p style={{ color: "#94A3B8", margin: "0 0 4px", fontSize: 11 }}>UPI ID: <strong style={{ color: "#F1F5F9" }}>{sub.paymentInfo.upiId}</strong></p>
              <p style={{ color: "#64748B", margin: "0 0 6px", fontSize: 10 }}>Pay ₹{sub.paymentInfo.amount}, then enter UTR below:</p>
              <input
                value={utr}
                onChange={e => setUtr(e.target.value)}
                placeholder="UTR / Transaction ID"
                style={{
                  width: "100%", boxSizing: "border-box", padding: "7px 10px",
                  background: "rgba(15,36,64,0.8)", border: "1px solid #1E3A5F",
                  borderRadius: 6, color: "#F1F5F9", fontSize: 12, outline: "none",
                }}
              />
              <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
                <button onClick={submitPayment} disabled={!utr.trim() || submitting} style={{
                  flex: 1, padding: "7px 0", borderRadius: 6,
                  background: utr.trim() ? "#22C55E" : "rgba(34,197,94,0.3)",
                  border: "none", color: utr.trim() ? "#fff" : "#475569",
                  fontWeight: 700, fontSize: 11, cursor: utr.trim() ? "pointer" : "not-allowed",
                }}>
                  {submitting ? "…" : "Submit"}
                </button>
                <button onClick={() => setShowPayment(false)} style={{
                  padding: "7px 10px", borderRadius: 6,
                  background: "rgba(100,116,139,0.2)", border: "none",
                  color: "#64748B", fontSize: 11, cursor: "pointer",
                }}>
                  ✕
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
