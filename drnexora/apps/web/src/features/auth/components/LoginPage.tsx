import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { loginApi } from "../services/authApi";
import { useAuthStore } from "../store/authStore";

export function LoginPage() {
  const navigate = useNavigate();
  const { setTokens, setUser } = useAuthStore();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPw, setShowPw] = useState(false);

  const handleSubmit = useCallback(async () => {
    if (!email.trim() || !password) return;
    setLoading(true);
    setError(null);
    try {
      const res = await loginApi({ email: email.trim().toLowerCase(), password, rememberMe });
      setTokens(res.accessToken, res.refreshToken);
      setUser(res.user);
      navigate("/dashboard");
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Login failed";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [email, password, rememberMe, setTokens, setUser, navigate]);

  const onKey = (e: React.KeyboardEvent) => { if (e.key === "Enter") handleSubmit(); };

  return (
    <div style={{
      minHeight: "100vh",
      background: "#030712",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "24px",
      fontFamily: "'DM Sans', system-ui, sans-serif",
    }}>
      {/* Background grid */}
      <div style={{
        position: "fixed", inset: 0, pointerEvents: "none",
        backgroundImage: "radial-gradient(circle at 50% 0%, rgba(29,78,216,0.12) 0%, transparent 60%), linear-gradient(rgba(15,36,64,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(15,36,64,0.4) 1px, transparent 1px)",
        backgroundSize: "100% 100%, 48px 48px, 48px 48px",
      }} />

      <div style={{ width: "100%", maxWidth: 420, position: "relative" }}>
        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: 48 }}>
          <div style={{
            display: "inline-flex", alignItems: "center", justifyContent: "center",
            width: 56, height: 56, borderRadius: 16,
            background: "linear-gradient(135deg, #1D4ED8, #3B82F6)",
            marginBottom: 16, boxShadow: "0 0 40px rgba(59,130,246,0.3)",
          }}>
            <span style={{ fontSize: 28 }}>⚕</span>
          </div>
          <div>
            <span style={{ fontFamily: "'Syne', sans-serif", fontSize: 26, fontWeight: 800, color: "#F1F5F9", letterSpacing: "0.04em" }}>DR</span>
            <span style={{ fontFamily: "'Syne', sans-serif", fontSize: 26, fontWeight: 800, color: "#3B82F6", letterSpacing: "0.04em" }}>NEXORA</span>
          </div>
          <p style={{ margin: "6px 0 0", fontSize: 13, color: "#475569", letterSpacing: "0.06em", textTransform: "uppercase" }}>
            Clinic Management Platform
          </p>
        </div>

        {/* Card */}
        <div style={{
          background: "rgba(10,20,40,0.85)",
          border: "1px solid #1E3A5F",
          borderRadius: 20,
          padding: "36px 32px",
          backdropFilter: "blur(20px)",
          boxShadow: "0 24px 80px rgba(0,0,0,0.5)",
        }}>
          <h2 style={{ margin: "0 0 6px", fontSize: 20, fontWeight: 700, color: "#F1F5F9", fontFamily: "'Syne', sans-serif" }}>
            Sign in
          </h2>
          <p style={{ margin: "0 0 28px", fontSize: 13, color: "#475569" }}>
            Enter your clinic credentials to continue
          </p>

          {/* Error */}
          {error && (
            <div style={{
              marginBottom: 20, padding: "12px 16px", borderRadius: 10,
              background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)",
              color: "#FCA5A5", fontSize: 13,
            }}>
              {error}
            </div>
          )}

          {/* Email */}
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#64748B", marginBottom: 6, letterSpacing: "0.05em", textTransform: "uppercase" }}>
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              onKeyDown={onKey}
              placeholder="doctor@yourclinic.com"
              autoComplete="email"
              style={{
                width: "100%", boxSizing: "border-box",
                background: "rgba(15,36,64,0.6)", border: "1px solid #1E3A5F",
                borderRadius: 10, padding: "12px 14px",
                color: "#F1F5F9", fontSize: 14, outline: "none",
                transition: "border-color 0.15s",
              }}
              onFocus={e => { e.target.style.borderColor = "#3B82F6"; }}
              onBlur={e => { e.target.style.borderColor = "#1E3A5F"; }}
            />
          </div>

          {/* Password */}
          <div style={{ marginBottom: 20 }}>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#64748B", marginBottom: 6, letterSpacing: "0.05em", textTransform: "uppercase" }}>
              Password
            </label>
            <div style={{ position: "relative" }}>
              <input
                type={showPw ? "text" : "password"}
                value={password}
                onChange={e => setPassword(e.target.value)}
                onKeyDown={onKey}
                placeholder="••••••••"
                autoComplete="current-password"
                style={{
                  width: "100%", boxSizing: "border-box",
                  background: "rgba(15,36,64,0.6)", border: "1px solid #1E3A5F",
                  borderRadius: 10, padding: "12px 42px 12px 14px",
                  color: "#F1F5F9", fontSize: 14, outline: "none",
                  transition: "border-color 0.15s",
                }}
                onFocus={e => { e.target.style.borderColor = "#3B82F6"; }}
                onBlur={e => { e.target.style.borderColor = "#1E3A5F"; }}
              />
              <button
                type="button"
                onClick={() => setShowPw(p => !p)}
                style={{
                  position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)",
                  background: "none", border: "none", cursor: "pointer",
                  color: "#475569", fontSize: 16, padding: 0,
                }}
              >
                {showPw ? "🙈" : "👁"}
              </button>
            </div>
          </div>

          {/* Remember me */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 28 }}>
            <input
              type="checkbox"
              id="rememberMe"
              checked={rememberMe}
              onChange={e => setRememberMe(e.target.checked)}
              style={{ width: 16, height: 16, accentColor: "#3B82F6", cursor: "pointer" }}
            />
            <label htmlFor="rememberMe" style={{ fontSize: 13, color: "#64748B", cursor: "pointer" }}>
              Stay signed in for 90 days
            </label>
          </div>

          {/* Submit */}
          <button
            onClick={handleSubmit}
            disabled={loading || !email || !password}
            style={{
              width: "100%", padding: "14px",
              background: loading || !email || !password
                ? "rgba(37,99,235,0.4)"
                : "linear-gradient(135deg, #1D4ED8, #3B82F6)",
              border: "none", borderRadius: 10,
              color: loading || !email || !password ? "#64748B" : "#fff",
              fontSize: 15, fontWeight: 700, cursor: loading ? "wait" : !email || !password ? "not-allowed" : "pointer",
              fontFamily: "'Syne', sans-serif", letterSpacing: "0.04em",
              transition: "all 0.15s",
              boxShadow: loading || !email || !password ? "none" : "0 4px 24px rgba(59,130,246,0.35)",
            }}
          >
            {loading ? "Signing in…" : "Sign In"}
          </button>
        </div>

        <p style={{ textAlign: "center", marginTop: 20, fontSize: 12, color: "#334155" }}>
          Contact your clinic administrator for account access
        </p>
      </div>
    </div>
  );
}
