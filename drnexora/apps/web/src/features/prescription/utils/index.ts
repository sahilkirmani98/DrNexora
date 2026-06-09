import { BloodGroup, type PrescriptionItem } from "../types";

// ─── RX NUMBER ────────────────────────────────────────────────────────────────

export function generateRxNumber(): string {
  const year = new Date().getFullYear();
  const suffix = String(Math.floor(Math.random() * 9000) + 1000);
  return `RX-${year}-${suffix}`;
}

// ─── DATE FORMATTING ─────────────────────────────────────────────────────────

export function formatDateIn(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export function todayFormatted(): string {
  return formatDateIn(new Date());
}

export function todayISO(): string {
  return new Date().toISOString().split("T")[0];
}

// ─── BLOOD GROUP ──────────────────────────────────────────────────────────────

export function formatBloodGroup(bloodGroup: BloodGroup): string {
  return bloodGroup.replace("_", "");
}

// ─── PATIENT ──────────────────────────────────────────────────────────────────

export function getPatientInitials(firstName: string, lastName: string): string {
  return `${firstName[0] ?? ""}${lastName[0] ?? ""}`.toUpperCase();
}

export function getPatientDisplayName(firstName: string, lastName: string): string {
  return `${firstName} ${lastName}`;
}

// ─── PRESCRIPTION ITEMS ───────────────────────────────────────────────────────

export function getValidPrescriptionItems(items: PrescriptionItem[]): PrescriptionItem[] {
  return items.filter((item) => item.selectedPreset !== null && item.durationDays > 0);
}

export function formatDosageSummary(item: PrescriptionItem): string {
  if (!item.selectedPreset) return "";
  const parts: string[] = [item.selectedPreset.dosageNotation];
  if (item.durationDays) parts.push(`${item.durationDays} days`);
  return parts.join(" · ");
}

// ─── MEDICINE SEARCH ─────────────────────────────────────────────────────────

export function medicineMatchesQuery(
  medicine: { name: string; genericName: string; brandName: string; strength: string },
  query: string
): boolean {
  if (!query.trim()) return true;
  const q = query.toLowerCase();
  return (
    medicine.name.toLowerCase().includes(q) ||
    medicine.genericName.toLowerCase().includes(q) ||
    medicine.brandName.toLowerCase().includes(q) ||
    medicine.strength.toLowerCase().includes(q)
  );
}

// ─── MISC ──────────────────────────────────────────────────────────────────────

export function pluralize(count: number, singular: string, plural: string): string {
  return count === 1 ? singular : plural;
}

export function cn(...classes: (string | undefined | false | null)[]): string {
  return classes.filter(Boolean).join(" ");
}
