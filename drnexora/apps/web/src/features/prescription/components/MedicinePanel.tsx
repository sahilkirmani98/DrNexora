import { useRef, useEffect } from "react";
import type { Medicine, MedicineTab } from "../../types";
import { DOSAGE_PRESETS } from "../../constants";
import { MedicineCard } from "./MedicineCard";

interface MedicinePanelProps {
  activeTab: MedicineTab;
  onTabChange: (tab: MedicineTab) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  medicines: Medicine[];
  isLoading: boolean;
  addedIds: Set<string>;
  onAddMedicine: (medicine: Medicine) => void;
}

const MEDICINE_TABS: { key: MedicineTab; label: string }[] = [
  { key: "favorites", label: "★ Favorites" },
  { key: "recents", label: "⏱ Recent" },
  { key: "search", label: "⌕ Search" },
  { key: "all", label: "All" },
];

export function MedicinePanel({
  activeTab,
  onTabChange,
  searchQuery,
  onSearchChange,
  medicines,
  isLoading,
  addedIds,
  onAddMedicine,
}: MedicinePanelProps) {
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (activeTab === "search") {
      const timer = setTimeout(() => searchRef.current?.focus(), 50);
      return () => clearTimeout(timer);
    }
  }, [activeTab]);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        background: "rgba(6,12,21,0.95)",
      }}
    >
      {/* Tabs */}
      <div
        style={{
          display: "flex",
          borderBottom: "1px solid #0F2440",
          padding: "0 16px",
        }}
      >
        {MEDICINE_TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => onTabChange(tab.key)}
            style={{
              flex: 1,
              padding: "10px 0",
              background: "none",
              border: "none",
              borderBottom:
                activeTab === tab.key
                  ? "2px solid #3B82F6"
                  : "2px solid transparent",
              color: activeTab === tab.key ? "#93C5FD" : "#475569",
              fontSize: 12,
              fontWeight: 600,
              cursor: "pointer",
              transition: "all 0.15s",
              marginBottom: -1,
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Search Input */}
      {activeTab === "search" && (
        <div
          style={{
            padding: "10px 16px",
            borderBottom: "1px solid #0F2440",
          }}
        >
          <div style={{ position: "relative" }}>
            <span
              style={{
                position: "absolute",
                left: 10,
                top: "50%",
                transform: "translateY(-50%)",
                color: "#475569",
                fontSize: 14,
              }}
            >
              ⌕
            </span>
            <input
              ref={searchRef}
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search medicines, generics, brands..."
              style={{
                width: "100%",
                padding: "8px 12px 8px 32px",
                background: "rgba(15,23,42,0.8)",
                border: "1px solid rgba(30,58,95,0.8)",
                borderRadius: 10,
                color: "#CBD5E1",
                fontSize: 13,
              }}
              autoFocus
            />
            {searchQuery && (
              <button
                onClick={() => onSearchChange("")}
                style={{
                  position: "absolute",
                  right: 10,
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "#475569",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  fontSize: 16,
                }}
              >
                ×
              </button>
            )}
          </div>
        </div>
      )}

      {/* Medicine Grid */}
      <div style={{ flex: 1, overflowY: "auto", padding: 16 }}>
        {isLoading ? (
          <div
            style={{
              textAlign: "center",
              color: "#1E3A5F",
              marginTop: 40,
              fontSize: 13,
            }}
          >
            Loading…
          </div>
        ) : (
          <>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 8,
              }}
            >
              {medicines.map((medicine) => (
                <MedicineCard
                  key={medicine.id}
                  medicine={medicine}
                  onAdd={onAddMedicine}
                  added={addedIds.has(medicine.id)}
                />
              ))}
            </div>
            {medicines.length === 0 && (
              <div
                style={{
                  textAlign: "center",
                  color: "#1E3A5F",
                  marginTop: 40,
                  fontSize: 13,
                  fontStyle: "italic",
                }}
              >
                No medicines found
              </div>
            )}
          </>
        )}
      </div>

      {/* Dosage Presets Footer */}
      <div
        style={{
          padding: "10px 16px",
          borderTop: "1px solid #0F2440",
          background: "rgba(6,12,21,0.9)",
        }}
      >
        <div
          style={{
            fontSize: 10.5,
            color: "#1E3A5F",
            textTransform: "uppercase",
            letterSpacing: "0.08em",
            marginBottom: 6,
          }}
        >
          Dosage Presets
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {DOSAGE_PRESETS.map((p) => (
            <span
              key={p.id}
              style={{
                fontSize: 11,
                color: "#334155",
                padding: "3px 8px",
                background: "rgba(15,23,42,0.8)",
                borderRadius: 6,
                border: "1px solid rgba(30,58,95,0.5)",
              }}
            >
              {p.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
