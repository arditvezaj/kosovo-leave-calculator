"use client";

/**
 * Saved state (settings and absences) in localStorage, exposed as an external
 * store for React's useSyncExternalStore. The server snapshot is null, so the
 * prerendered HTML shows a loading state and the browser fills in the data.
 */

import { useSyncExternalStore } from "react";
import { todayLocalISO, type ISODate } from "@/lib/leave/dates";
import type { Absence, Settings } from "@/lib/leave/types";
import {
  backupFileName,
  createBackup,
  EMPTY_STATE as EMPTY,
  parseBackup,
  sanitizeState,
  type ParseBackupResult,
  type StoredState,
} from "./backup";

export type { StoredState } from "./backup";

const KEY = "kosovo-leave-calculator:v1";

function sanitize(raw: unknown): StoredState {
  return sanitizeState(raw).state;
}

let cachedRaw: string | null | undefined;
let cachedState: StoredState = EMPTY;
const listeners = new Set<() => void>();

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function getSnapshot(): StoredState {
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    try {
      cachedState = raw ? sanitize(JSON.parse(raw)) : EMPTY;
    } catch {
      cachedState = EMPTY;
    }
  }
  return cachedState;
}

function getServerSnapshot(): null {
  return null;
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) cb();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

function write(next: StoredState) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage full or blocked: keep the in-memory value so the UI still works.
    cachedRaw = JSON.stringify(next);
    cachedState = next;
  }
  for (const l of listeners) l();
}

export const leaveStore = {
  setSettings(patch: Partial<Settings>) {
    const cur = getSnapshot();
    write({ ...cur, settings: { ...cur.settings, ...patch } });
  },
  upsertAbsence(a: Absence) {
    const cur = getSnapshot();
    const exists = cur.absences.some((x) => x.id === a.id);
    write({
      ...cur,
      absences: exists ? cur.absences.map((x) => (x.id === a.id ? a : x)) : [...cur.absences, a],
    });
  },
  removeAbsence(id: string) {
    const cur = getSnapshot();
    write({ ...cur, absences: cur.absences.filter((x) => x.id !== id) });
  },
  /** Downloads the current data as a JSON file. */
  exportBackup() {
    const backup = createBackup(getSnapshot(), new Date());
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = backupFileName(todayLocalISO());
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
  /** Checks a backup file's text without changing anything. */
  readBackup(text: string): ParseBackupResult {
    return parseBackup(text);
  },
  /** Replaces all saved data with an imported state. */
  replaceAll(next: StoredState) {
    write(next);
  },
  reset() {
    try {
      window.localStorage.removeItem(KEY);
    } catch {
      // ignore
    }
    cachedRaw = undefined;
    for (const l of listeners) l();
  },
};

/** null until the browser has loaded the saved state. */
export function useLeaveState(): StoredState | null {
  return useSyncExternalStore<StoredState | null>(subscribe, getSnapshot, getServerSnapshot);
}

// --- Today -----------------------------------------------------------------

function subscribeToday(cb: () => void): () => void {
  const id = window.setInterval(cb, 60_000);
  window.addEventListener("focus", cb);
  return () => {
    window.clearInterval(id);
    window.removeEventListener("focus", cb);
  };
}

/** Today's local date, read only in the browser (null during server rendering). */
export function useToday(): ISODate | null {
  return useSyncExternalStore<ISODate | null>(subscribeToday, () => todayLocalISO(), () => null);
}
