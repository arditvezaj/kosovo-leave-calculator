import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "@/lib/leave/calculate";
import { createBackup, parseBackup, sanitizeState, type StoredState } from "./backup";

const state: StoredState = {
  settings: { ...DEFAULT_SETTINGS, startDate: "2024-01-01", singleParent: true, yearMode: "calendar" },
  absences: [
    { id: "a1", type: "annual", start: "2026-07-27", end: "2026-08-07", note: "Pushimet verore" },
    { id: "a2", type: "sick", start: "2026-03-02", end: "2026-03-04" },
  ],
};

describe("backup", () => {
  it("round-trips through JSON", () => {
    const text = JSON.stringify(createBackup(state, new Date("2026-12-14T10:00:00Z")));
    const res = parseBackup(text);
    expect(res).toEqual({ ok: true, state, skipped: 0 });
    expect(JSON.parse(text)).toMatchObject({ app: "kosovo-leave-calculator", version: 1, exportedAt: "2026-12-14T10:00:00.000Z" });
  });

  it("rejects text that is not JSON", () => {
    expect(parseBackup("hello")).toEqual({ ok: false, reason: "notJson" });
  });

  it("rejects JSON from another app", () => {
    expect(parseBackup(JSON.stringify({ settings: {}, absences: [] }))).toEqual({ ok: false, reason: "notBackup" });
  });

  it("rejects a backup from a newer version", () => {
    const b = { ...createBackup(state, new Date()), version: 99 };
    expect(parseBackup(JSON.stringify(b))).toEqual({ ok: false, reason: "newerVersion" });
  });

  it("drops invalid and duplicate absences and counts them", () => {
    const b = createBackup(state, new Date());
    const broken = {
      ...b,
      absences: [
        ...b.absences,
        { id: "a1", type: "annual", start: "2026-01-05", end: "2026-01-06" }, // duplicate id
        { id: "x", type: "holiday", start: "2026-01-05", end: "2026-01-06" }, // unknown type
        { id: "y", type: "annual", start: "2026-02-30", end: "2026-03-01" }, // invalid date
        "nonsense",
      ],
    };
    const res = parseBackup(JSON.stringify(broken));
    expect(res.ok && res.skipped).toBe(4);
    expect(res.ok && res.state.absences.map((a) => a.id)).toEqual(["a1", "a2"]);
  });

  it("falls back to defaults for invalid settings", () => {
    const { state: s } = sanitizeState({ settings: { startDate: "31.12.2024", workWeek: 7, carryoverMonths: -3 }, absences: [] });
    expect(s.settings).toMatchObject({ startDate: null, workWeek: 5, carryoverMonths: 0 });
  });
});
