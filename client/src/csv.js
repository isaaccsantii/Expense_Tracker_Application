// CSV export (Phase 2). Builds the file in the browser from the list that's already on screen.

// Quotes a value when it contains a comma, quote or line break (RFC 4180), and stops spreadsheet
// "formula injection": Excel runs a cell that starts with = + - or @ as a formula, so a description
// like =HYPERLINK(...) gets a leading apostrophe and stays plain text.
function cell(value) {
  let text = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function expensesToCSV(expenses) {
  const header = ["Date", "Description", "Category", "Amount"];
  const rows = expenses.map((e) => [e.expense_date, cell(e.description), cell(e.category), e.amount.toFixed(2)]);
  return [header, ...rows].map((row) => row.join(",")).join("\r\n");
}

// Starts a download without a server round trip. The BOM (﻿) tells Excel the file is UTF-8.
export function downloadCSV(filename, csvText) {
  const blob = new Blob(["﻿", csvText], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
