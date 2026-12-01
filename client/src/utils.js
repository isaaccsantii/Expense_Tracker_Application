// Formatting helpers shared by components

export const money = (n) =>
  Number(n || 0).toLocaleString("en-US", { style: "currency", currency: "USD" });

// $1,234 with no cents, for chart axes
export const moneyShort = (n) =>
  Number(n || 0).toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

// "2026-11-05" -> a local Date (parsed from its parts, so there's no time zone shift)
function toDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

// "2026-11-05" -> "Nov 5, 2026"
export const prettyDate = (iso) =>
  toDate(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

// "2026-11-05" -> "Nov 5"
export const shortDate = (iso) => toDate(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });

// Today's date as YYYY-MM-DD in the user's local time zone
export function todayISO() {
  const t = new Date();
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
}

export const currentMonth = () => todayISO().slice(0, 7);

// A YYYY-MM string that isn't in the future, or the current month
export function validMonth(value) {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(value || "") && value <= currentMonth() ? value : currentMonth();
}

// Moves a YYYY-MM string forward or back by `delta` months
export function shiftMonth(month, delta) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

// "2026-11" -> "November 2026"
export function monthLabel(month) {
  const [y, m] = month.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

// "2026-11" -> "November"
export function monthName(month) {
  const [y, m] = month.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-US", { month: "long" });
}

// 12.5 -> "+12.5%", -3 -> "-3%", null -> "—"
export function percentText(percent) {
  if (percent === null || percent === undefined) return "—";
  const rounded = Math.round(percent * 10) / 10;
  return `${rounded > 0 ? "+" : ""}${rounded}%`;
}
