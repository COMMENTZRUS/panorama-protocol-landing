const FORMULA_PREFIX_RE = /^[\s]*[=+\-@|]|^[\t\r]/;

export function escapeCell(value: unknown): string {
  let s = value === null || value === undefined ? "" : String(value);
  if (FORMULA_PREFIX_RE.test(s)) {
    s = `'${s}`;
  }
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

/** Rows are arrays of primitive cells (header row first). */
export function rowsToCsv(rows: unknown[][]): string {
  return rows.map((r) => r.map(escapeCell).join(",")).join("\r\n");
}

export function sanitizeCsvFilename(filename: string): string {
  const base = filename.split(/[\\/]/).pop() ?? "";
  const cleaned = base
    .replace(/\.\.+/g, "")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/^[._]+/, "")
    .slice(0, 120);
  if (!cleaned) return "export.csv";
  return cleaned.endsWith(".csv") ? cleaned : `${cleaned}.csv`;
}

export function downloadCsv(filename: string, csv: string): void {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = sanitizeCsvFilename(filename);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}
