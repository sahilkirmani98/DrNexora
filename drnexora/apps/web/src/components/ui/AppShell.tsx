// src/components/ui/AppShell.tsx
import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../features/auth/hooks/useAuth";
import { SubscriptionBanner } from "./SubscriptionBanner";

interface NavItem { to: string; icon: string; label: string; roles?: string[] }

const NAV: NavItem[] = [
  { to: "/dashboard",  icon: "◈",  label: "Dashboard" },
  { to: "/patients",   icon: "👥", label: "Patients"  },
  { to: "/queue",      icon: "🔢", label: "Queue",     roles: ["DOCTOR", "NURSE", "RECEPTIONIST", "CLINIC_ADMIN"] },
  { to: "/reports",    icon: "📊", label: "Reports",   roles: ["DOCTOR", "CLINIC_ADMIN"] },
  { to: "/admin",      icon: "⚙️", label: "Admin",     roles: ["CLINIC_ADMIN"] },
];

const DOT = { width: 6, height: 6, borderRadius: "50%", background: "#22C55E", display: "inline-block", marginLeft: 6 } as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();

  const W = collapsed ? 64 : 220;

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#030712", fontFamily: "'DM Sans', system-ui, sans-serif" }}>
      {/* Sidebar */}
      <aside style={{
        width: W, minHeight: "100vh", background: "rgba(6,12,21,0.98)",
        borderRight: "1px solid #0F2440", display: "flex", flexDirection: "column",
        transition: "width 0.2s", position: "fixed", top: 0, left: 0, bottom: 0, zIndex: 50,
      }}>
        {/* Logo */}
        <div style={{ padding: collapsed ? "16px 0" : "16px 20px", height: 56, display: "flex", alignItems: "center", borderBottom: "1px solid #0F2440", justifyContent: collapsed ? "center" : "space-between" }}>
          {!collapsed && (
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 28, height: 28, borderRadius: 8, background: "linear-gradient(135deg,#1D4ED8,#3B82F6)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15 }}>⚕</div>
              <span style={{ fontFamily: "'Syne',sans-serif", fontSize: 16, fontWeight: 800 }}>
                <span style={{ color: "#F1F5F9" }}>DR</span>
                <span style={{ color: "#3B82F6" }}>NEXORA</span>
              </span>
            </div>
          )}
          <button onClick={() => setCollapsed(c => !c)} style={{ background: "none", border: "none", cursor: "pointer", color: "#475569", fontSize: 18, padding: 4 }}>
            {collapsed ? "→" : "←"}
          </button>
        </div>

        {/* Subscription banner */}
        {!collapsed && <SubscriptionBanner />}

        {/* Nav */}
        <nav style={{ flex: 1, padding: "12px 8px", display: "flex", flexDirection: "column", gap: 2 }}>
          {NAV.filter(item => !item.roles || (user && item.roles.includes(user.role))).map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              style={({ isActive }) => ({
                display: "flex", alignItems: "center", gap: 12,
                padding: collapsed ? "10px 0" : "10px 12px",
                borderRadius: 10, textDecoration: "none",
                background: isActive ? "rgba(59,130,246,0.12)" : "transparent",
                border: `1px solid ${isActive ? "rgba(59,130,246,0.3)" : "transparent"}`,
                color: isActive ? "#93C5FD" : "#64748B",
                fontSize: 14, fontWeight: isActive ? 600 : 400,
                transition: "all 0.12s",
                justifyContent: collapsed ? "center" : "flex-start",
              })}
            >
              <span style={{ fontSize: 18, lineHeight: 1 }}>{item.icon}</span>
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* User */}
        <div style={{ padding: collapsed ? "12px 8px" : "12px 16px", borderTop: "1px solid #0F2440" }}>
          {!collapsed && user && (
            <div style={{ marginBottom: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <div style={{ width: 30, height: 30, borderRadius: 8, background: "linear-gradient(135deg,#1D4ED8,#6366F1)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, color: "#fff", fontWeight: 700 }}>
                  {user.firstName[0]}{user.lastName[0]}
                </div>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: "#94A3B8" }}>{user.firstName} {user.lastName}</div>
                  <div style={{ fontSize: 10.5, color: "#475569" }}>{user.role.replace("_", " ")}<span style={DOT}/></div>
                </div>
              </div>
            </div>
          )}
          <button
            onClick={logout}
            style={{
              width: "100%", padding: "8px 12px", borderRadius: 8,
              background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)",
              color: "#F87171", fontSize: 12, fontWeight: 600, cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
            }}
          >
            <span>⏻</span>{!collapsed && "Sign Out"}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main style={{ marginLeft: W, flex: 1, transition: "margin-left 0.2s", minHeight: "100vh" }}>
        {children}
      </main>
    </div>
  );
}
