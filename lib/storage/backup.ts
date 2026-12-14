/**
 * Validation of saved data and the JSON backup format. Pure functions: used by
 * the localStorage store and by export/import.
 */

import { DEFAULT_SETTINGS } from "@/lib/leave/calculate";
import { isValidISO } from "@/lib/leave/dates";
import { LEAVE_TYPES, type Absence, type LeaveType, type Settings } from "@/lib/leave/types";

export interface StoredState {
  settings: Settings;
  absences: Absence[];
}

export const EMPTY_STATE: StoredState = { settings: DEFAULT_SETTINGS, absences: [] };

/** Identifies our backup files. */
export const BACKUP_APP_ID = "kosovo-leave-calculator";
export const BACKUP_VERSION = 1;

export interface BackupFile extends StoredState {
  app: typeof BACKUP_APP_ID;
  version: number;
  exportedAt: string;
}

function num(v: unknown, fallback: number, min: number, max: number): number {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.floor(n))) : fallback;
}

/**
 * Turns unknown data into a valid state. Invalid fields fall back to defaults;
 * invalid absences (and repeated ids) are dropped and counted in `skipped`.
 */
export function sanitizeState(raw: unknown): { state: StoredState; skipped: number } {
  if (!raw || typeof raw !== "object") return { state: EMPTY_STATE, skipped: 0 };
  const r = raw as { settings?: Partial<Settings>; absences?: unknown };
  const s = (r.settings && typeof r.settings === "object" ? r.settings : {}) as Partial<Settings>;
  const settings: Settings = {
    startDate: typeof s.startDate === "string" && isValidISO(s.startDate) ? s.startDate : null,
    priorExperienceYears: num(s.priorExperienceYears, 0, 0, 60),
    priorExperienceMonths: num(s.priorExperienceMonths, 0, 0, 11),
    motherChildUnder3: s.motherChildUnder3 === true,
    singleParent: s.singleParent === true,
    disability: s.disability === true,
    harmfulConditions: s.harmfulConditions === true,
    workWeek: s.workWeek === 6 ? 6 : 5,
    yearMode: s.yearMode === "calendar" ? "calendar" : "startDate",
    carryoverMonths: num(s.carryoverMonths, DEFAULT_SETTINGS.carryoverMonths, 0, 60),
  };
  let skipped = 0;
  const ids = new Set<string>();
  const absences: Absence[] = [];
  for (const a of Array.isArray(r.absences) ? r.absences : []) {
    const x = (a && typeof a === "object" ? a : {}) as Partial<Absence>;
    if (
      typeof x.id !== "string" ||
      x.id === "" ||
      x.id.length > 100 ||
      ids.has(x.id) ||
      !LEAVE_TYPES.includes(x.type as LeaveType) ||
      typeof x.start !== "string" ||
      typeof x.end !== "string" ||
      !isValidISO(x.start) ||
      !isValidISO(x.end)
    ) {
      skipped++;
      continue;
    }
    ids.add(x.id);
    absences.push({
      id: x.id,
      type: x.type as LeaveType,
      start: x.start,
      end: x.end,
      note: typeof x.note === "string" && x.note.trim() ? x.note.slice(0, 500) : undefined,
    });
  }
  return { state: { settings, absences }, skipped };
}

export function createBackup(state: StoredState, exportedAt: Date): BackupFile {
  return {
    app: BACKUP_APP_ID,
    version: BACKUP_VERSION,
    exportedAt: exportedAt.toISOString(),
    settings: state.settings,
    absences: state.absences,
  };
}

export type ParseBackupResult =
  | { ok: true; state: StoredState; skipped: number }
  | { ok: false; reason: "notJson" | "notBackup" | "newerVersion" };

/** Reads a backup file's text. Rejects files that are not ours. */
export function parseBackup(text: string): ParseBackupResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, reason: "notJson" };
  }
  if (!data || typeof data !== "object") return { ok: false, reason: "notBackup" };
  const d = data as Partial<BackupFile>;
  if (d.app !== BACKUP_APP_ID || typeof d.settings !== "object" || !Array.isArray(d.absences)) {
    return { ok: false, reason: "notBackup" };
  }
  if (typeof d.version !== "number" || d.version > BACKUP_VERSION) {
    return { ok: false, reason: "newerVersion" };
  }
  const { state, skipped } = sanitizeState(d);
  return { ok: true, state, skipped };
}

/** File name such as "pushimet-2026-12-14.json". */
export function backupFileName(todayISO: string): string {
  return `pushimet-${todayISO}.json`;
}
