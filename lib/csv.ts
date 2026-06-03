// Minimal, dependency-free CSV serializer (RFC 4180). Values containing a
// comma, quote, or newline are wrapped in double quotes with internal quotes
// doubled. Everything is rendered as a string at the edge — money stays as
// integer-cent strings so it never round-trips through a float.

export type CsvValue = string | number | null | undefined;

function escapeCell(value: CsvValue): string {
  const s = value == null ? "" : String(value);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function toCsv(headers: string[], rows: CsvValue[][]): string {
  const lines = [headers, ...rows].map((row) => row.map(escapeCell).join(","));
  // Trailing newline keeps POSIX tools happy.
  return lines.join("\r\n") + "\r\n";
}
