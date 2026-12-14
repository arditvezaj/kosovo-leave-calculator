import { formatDMY, type ISODate } from "@/lib/leave/dates";
import { sq, type Dict } from "./sq";

/** The active dictionary. Swap here (or make it a setting) when more languages exist. */
export const t: Dict = sq;

/** Numbers with a decimal comma (13,5), at most 2 decimals. */
export function fmtNum(n: number): string {
  const rounded = Math.round(n * 100) / 100;
  return String(rounded).replace(".", ",");
}

export function fmtDays(n: number): string {
  return t.common.days(fmtNum(n));
}

export function fmtDate(iso: ISODate): string {
  return formatDMY(iso);
}

/**
 * Parses DD.MM.YYYY into ISO, or null. Also accepts D.M.YYYY, the separators
 * "/", "-", "," or a space (phone keypads), and 8 digits without separators.
 */
export function parseDMY(text: string): ISODate | null {
  const m =
    /^\s*(\d{1,2})\s*[./,\s-]\s*(\d{1,2})\s*[./,\s-]\s*(\d{4})\s*$/.exec(text) ??
    /^\s*(\d{2})(\d{2})(\d{4})\s*$/.exec(text);
  if (!m) return null;
  const d = Number(m[1]);
  const mo = Number(m[2]);
  const y = Number(m[3]);
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}
