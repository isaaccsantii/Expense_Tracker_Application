// Shared validation rules and date/money helpers (no database access here)

export const USERNAME_RULE = /^[A-Za-z0-9_.-]{3,30}$/;
export const MONTH_RULE = /^\d{4}-(0[1-9]|1[0-2])$/;          // YYYY-MM
export const MONEY_RULE = /^\d+(\.\d{1,2})?$/;                // positive, at most 2 decimals
export const COLOR_RULE = /^#[0-9a-fA-F]{6}$/;                // #rrggbb
export const ID_RULE = /^\d{1,9}$/;                          // fits in an INTEGER column

const pad = (n) => String(n).padStart(2, "0");

// Today's date as YYYY-MM-DD in the server's local time zone (toISOString() would use UTC)
export function todayISO() {
  const t = new Date();
  return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
}

export const currentMonth = () => todayISO().slice(0, 7);

// True for a real calendar date such as 2026-02-28 (rejects 2026-02-31)
export function isRealDate(text) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(text || ""));
  if (!match) return false;
  const [y, m, d] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

export function daysInMonth(month) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

// First and last day of a YYYY-MM month, as strings PostgreSQL understands
export function monthRange(month) {
  return [`${month}-01`, `${month}-${pad(daysInMonth(month))}`];
}

// Moves a YYYY-MM string forward or back by `delta` months
export function shiftMonth(month, delta) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
}

// Validates a money value such as "12.50". Returns { value } or { error }.
export function parseMoney(input, label = "Amount") {
  const text = String(input ?? "").trim();
  if (!MONEY_RULE.test(text) || Number(text) <= 0) {
    return { error: `${label} must be a number greater than 0, with at most 2 decimal places.` };
  }
  if (Number(text) > 99999999.99) return { error: `${label} is too large.` };
  return { value: Number(text) };
}

export const round2 = (n) => Math.round(n * 100) / 100;
