import { describe, expect, it } from "vitest";
import { calculate, countWorkingDays, DEFAULT_SETTINGS } from "./calculate";
import type { Absence, LeaveType, Settings } from "./types";

let seq = 0;
function abs(type: LeaveType, start: string, end: string): Absence {
  seq++;
  return { id: `a${String(seq).padStart(3, "0")}`, type, start, end };
}

function settings(over: Partial<Settings>): Settings {
  return { ...DEFAULT_SETTINGS, ...over };
}

describe("leave years counted from the start date", () => {
  it("gives a full 20-day year per anniversary, with a 6-month deadline", () => {
    const r = calculate({
      settings: settings({ startDate: "2024-03-01" }),
      absences: [],
      today: "2025-03-15",
    });
    expect(r.years).toHaveLength(2);
    const [y1, y2] = r.years;
    expect(y1).toMatchObject({
      index: 1,
      start: "2024-03-01",
      end: "2025-02-28",
      entitled: 20,
      usableFrom: "2024-09-01",
      validUntil: "2025-08-31",
      status: "past",
    });
    expect(y2).toMatchObject({ start: "2025-03-01", end: "2026-02-28", entitled: 20, status: "current" });
    expect(r.summary.remaining).toBe(40);
    expect(r.summary.nextDeadline).toEqual({ date: "2025-08-31", days: 20 });
  });

  it("uses the configured carry-over months for the deadline", () => {
    const r = calculate({
      settings: settings({ startDate: "2024-03-01", carryoverMonths: 3 }),
      absences: [],
      today: "2024-04-01",
    });
    expect(r.years[0].validUntil).toBe("2025-05-31");
  });
});

describe("calendar years (by the law)", () => {
  it("pro-rates the first year at 1.5 days per full month, deadline 30 June", () => {
    const r = calculate({
      settings: settings({ startDate: "2025-03-15", yearMode: "calendar" }),
      absences: [],
      today: "2026-01-10",
    });
    const [y1, y2] = r.years;
    // 15.03 → 14.12 = 9 full months → 13.5 days
    expect(y1).toMatchObject({ start: "2025-03-15", end: "2025-12-31", entitled: 13.5, validUntil: "2026-06-30" });
    expect(y1.breakdown.proratedMonths).toBe(9);
    expect(y2).toMatchObject({ start: "2026-01-01", end: "2026-12-31", entitled: 20, validUntil: "2027-06-30" });
  });

  it("does not pro-rate when employment starts on 1 January", () => {
    const r = calculate({
      settings: settings({ startDate: "2025-01-01", yearMode: "calendar" }),
      absences: [],
      today: "2025-06-01",
    });
    expect(r.years[0].entitled).toBe(20);
  });
});

describe("working days, weekends and holidays", () => {
  it("skips weekends and an Art. 4 substitute holiday (9 May 2026 is a Saturday)", () => {
    const a = abs("annual", "2026-05-04", "2026-05-15");
    const r = calculate({ settings: settings({ startDate: "2024-01-01" }), absences: [a], today: "2026-06-01" });
    const res = r.absences[0];
    expect(res.calendarDays).toBe(12);
    expect(res.holidaysExcluded).toBe(1); // Monday 11.05.2026
    expect(res.countedDays).toBe(9);
  });

  it("does not count a holiday on a working day (Art. 34(1)): Easter Monday 2025", () => {
    const a = abs("annual", "2025-04-14", "2025-04-25");
    const r = calculate({ settings: settings({ startDate: "2024-01-01" }), absences: [a], today: "2025-05-01" });
    // 21.04.2025 is both Easter Mondays: one day off, not two
    expect(r.absences[0].holidaysExcluded).toBe(1);
    expect(r.absences[0].countedDays).toBe(9);
  });

  it("counts Saturdays in a 6-day week", () => {
    expect(countWorkingDays("2026-05-16", "2026-05-23", 5)).toBe(5);
    expect(countWorkingDays("2026-05-16", "2026-05-23", 6)).toBe(7);
  });
});

describe("leave crossing the end of a leave year", () => {
  it("splits the entry when the older balance runs out", () => {
    const first = abs("annual", "2024-09-02", "2024-09-20"); // 15 days, year 1
    const cross = abs("annual", "2025-02-24", "2025-03-07"); // 10 days, crosses 01.03.2025
    const r = calculate({
      settings: settings({ startDate: "2024-03-01" }),
      absences: [first, cross],
      today: "2025-04-01",
    });
    const res = r.absences.find((x) => x.absence.id === cross.id)!;
    expect(res.countedDays).toBe(10);
    expect(res.charges).toEqual([
      { yearIndex: 1, days: 5, overdraft: false },
      { yearIndex: 2, days: 5, overdraft: false },
    ]);
    expect(r.years[0].remaining).toBe(0);
    expect(r.years[1].used).toBe(5);
  });

  it("takes from the older balance first, even after the new year started", () => {
    const a = abs("annual", "2025-03-03", "2025-03-07");
    const r = calculate({ settings: settings({ startDate: "2024-03-01" }), absences: [a], today: "2025-04-01" });
    expect(r.absences[0].charges).toEqual([{ yearIndex: 1, days: 5, overdraft: false }]);
  });
});

describe("deadlines and expiry", () => {
  const s = settings({ startDate: "2023-01-02" });

  it("uses an old balance before its deadline and expires the rest", () => {
    const before = abs("annual", "2024-06-03", "2024-06-07");
    const r = calculate({ settings: s, absences: [before], today: "2024-12-01" });
    const [y1, y2] = r.years;
    expect(y1.validUntil).toBe("2024-07-01");
    expect(r.absences[0].charges).toEqual([{ yearIndex: 1, days: 5, overdraft: false }]);
    expect(y1).toMatchObject({ used: 5, remaining: 0, expired: 15, isExpired: true });
    expect(y2).toMatchObject({ used: 0, remaining: 20, expired: 0 });
    expect(r.summary.expired).toBe(15);
    expect(r.summary.remaining).toBe(20);
  });

  it("charges days after the deadline to the next year", () => {
    const after = abs("annual", "2024-07-02", "2024-07-02");
    const r = calculate({ settings: s, absences: [after], today: "2024-12-01" });
    expect(r.absences[0].charges).toEqual([{ yearIndex: 2, days: 1, overdraft: false }]);
    expect(r.years[0].expired).toBe(20);
  });

  it("warns about days that expire soon", () => {
    const r = calculate({ settings: s, absences: [], today: "2024-06-15" });
    const w = r.warnings.find((x) => x.code === "aboutToExpire");
    expect(w?.params).toMatchObject({ days: 20, date: "2024-07-01", year: 1 });
  });
});

describe("over the balance and before 6 months", () => {
  it("flags days beyond the balance", () => {
    const a = abs("annual", "2024-07-01", "2024-08-02"); // 25 working days
    const r = calculate({ settings: settings({ startDate: "2024-01-01" }), absences: [a], today: "2024-12-01" });
    expect(r.absences[0].countedDays).toBe(25);
    expect(r.absences[0].charges).toEqual([
      { yearIndex: 1, days: 20, overdraft: false },
      { yearIndex: 1, days: 5, overdraft: true },
    ]);
    expect(r.years[0].remaining).toBe(-5);
    expect(r.absences[0].warnings.map((w) => w.code)).toContain("overBalance");
  });

  it("allows leave before 6 months but warns (Art. 35)", () => {
    const a = abs("annual", "2024-03-04", "2024-03-08");
    const r = calculate({ settings: settings({ startDate: "2024-01-01" }), absences: [a], today: "2024-04-01" });
    expect(r.absences[0].countedDays).toBe(5);
    const w = r.absences[0].warnings.find((x) => x.code === "beforeSixMonths");
    expect(w?.params).toEqual({ date: "2024-07-01" });
  });

  it("shows days earned so far at 1.5 per full month (Art. 36)", () => {
    const r = calculate({ settings: settings({ startDate: "2025-01-01" }), absences: [], today: "2025-04-15" });
    expect(r.summary.earnedSoFarCurrentYear).toBe(4.5);
    expect(r.summary.payableIfEndedToday).toBe(4.5);
  });
});

describe("+1 day for every 5 years (Art. 32(2)) and other extras", () => {
  it("adds the day from the leave year that starts after 5 years at this employer", () => {
    const r = calculate({ settings: settings({ startDate: "2015-01-01" }), absences: [], today: "2021-02-01" });
    expect(r.years[4].entitled).toBe(20); // 2019: 4 years done
    expect(r.years[5].entitled).toBe(21); // 2020: 5 years done
    expect(r.years[5].breakdown.serviceYears).toBe(5);
  });

  it("counts prior experience: threshold reached in the middle of leave year 1", () => {
    const r = calculate({
      settings: settings({ startDate: "2024-01-01", priorExperienceYears: 4, priorExperienceMonths: 6 }),
      absences: [],
      today: "2024-02-01",
    });
    // 5 years reached on 01.07.2024, inside year 1 → the extra day applies to year 1
    expect(r.years[0].entitled).toBe(21);
  });

  it("calendar mode: 5 years reached mid-year count for that calendar year", () => {
    const r = calculate({
      settings: settings({ startDate: "2020-07-01", yearMode: "calendar" }),
      absences: [],
      today: "2025-02-01",
    });
    const y2024 = r.years.find((y) => y.start === "2024-01-01")!;
    const y2025 = r.years.find((y) => y.start === "2025-01-01")!;
    expect(y2024.entitled).toBe(20);
    expect(y2025.entitled).toBe(21);
  });

  it("gives +2 only once for several Art. 32(4) categories", () => {
    const r = calculate({
      settings: settings({ startDate: "2024-01-01", motherChildUnder3: true, singleParent: true, disability: true }),
      absences: [],
      today: "2024-02-01",
    });
    expect(r.years[0].entitled).toBe(22);
  });

  it("raises the total to 30 for harmful conditions (Art. 32(3))", () => {
    const r = calculate({
      settings: settings({ startDate: "2024-01-01", harmfulConditions: true, singleParent: true }),
      absences: [],
      today: "2024-02-01",
    });
    expect(r.years[0].entitled).toBe(30);
    expect(r.years[0].breakdown.harmfulMinimumApplied).toBe(true);
  });
});

describe("sick leave during annual leave (Art. 34(2))", () => {
  it("sick days win over annual days", () => {
    const annual = abs("annual", "2025-07-07", "2025-07-18");
    const sick = abs("sick", "2025-07-09", "2025-07-10");
    const r = calculate({ settings: settings({ startDate: "2024-01-01" }), absences: [annual, sick], today: "2025-08-01" });
    const a = r.absences.find((x) => x.absence.id === annual.id)!;
    expect(a.workingDays).toBe(10);
    expect(a.sickDaysExcluded).toBe(2);
    expect(a.countedDays).toBe(8);
    const sickTotal = r.totals.find((t) => t.type === "sick")!;
    expect(sickTotal.workingDays).toBe(2);
  });

  it("warns when sick leave exceeds 20 working days in a year", () => {
    const sick = abs("sick", "2025-09-01", "2025-09-30"); // 22 working days
    const r = calculate({ settings: settings({ startDate: "2024-01-01" }), absences: [sick], today: "2025-10-01" });
    const w = r.warnings.find((x) => x.code === "sickOverLimit");
    expect(w?.params).toMatchObject({ year: 2025, days: 22, over: 2 });
    expect(r.absences[0].warnings.map((x) => x.code)).toContain("medicalCertificate");
  });

  it("does not reduce annual leave for other leave types", () => {
    const m = abs("marriage", "2025-09-01", "2025-09-05");
    const r = calculate({ settings: settings({ startDate: "2024-01-01" }), absences: [m], today: "2025-10-01" });
    expect(r.years.every((y) => y.used === 0)).toBe(true);
    expect(r.totals.find((t) => t.type === "marriage")!.workingDays).toBe(5);
  });

  it("warns when a per-event limit is exceeded", () => {
    const b = abs("bloodDonation", "2025-09-01", "2025-09-02");
    const r = calculate({ settings: settings({ startDate: "2024-01-01" }), absences: [b], today: "2025-10-01" });
    expect(r.absences[0].warnings.find((w) => w.code === "perEventLimit")?.params).toEqual({ limit: 1, days: 2 });
  });
});

describe("10 consecutive working days (Art. 37(5))", () => {
  const s = settings({ startDate: "2023-01-02" });

  it("warns for a finished year without a 10-day block", () => {
    const r = calculate({
      settings: s,
      absences: [abs("annual", "2024-05-06", "2024-05-10"), abs("annual", "2024-08-05", "2024-08-09")],
      today: "2025-02-01",
    });
    const w = r.warnings.find((x) => x.code === "noTenDayBlock");
    expect(w?.params).toEqual({ year: 2, longest: 5 });
  });

  it("accepts a block across a weekend", () => {
    const r = calculate({
      settings: s,
      absences: [abs("annual", "2024-09-02", "2024-09-13")],
      today: "2025-02-01",
    });
    expect(r.warnings.find((x) => x.code === "noTenDayBlock")).toBeUndefined();
  });

  it("is not broken by a holiday inside the block", () => {
    // 2024: 09.04 (Constitution Day) and 10.04 (Bajram) sit inside this range
    const r = calculate({
      settings: s,
      absences: [abs("annual", "2024-04-02", "2024-04-17")],
      today: "2025-02-01",
    });
    expect(r.absences[0].holidaysExcluded).toBe(2);
    expect(r.absences[0].countedDays).toBe(10);
    expect(r.warnings.find((x) => x.code === "noTenDayBlock")).toBeUndefined();
  });

  it("is broken by sick days", () => {
    const r = calculate({
      settings: s,
      absences: [abs("annual", "2024-09-02", "2024-09-13"), abs("sick", "2024-09-06", "2024-09-06")],
      today: "2025-02-01",
    });
    expect(r.warnings.find((x) => x.code === "noTenDayBlock")?.params).toEqual({ year: 2, longest: 5 });
  });

  it("only gives an info for the current year", () => {
    const r = calculate({ settings: s, absences: [], today: "2025-02-01" });
    const w = r.warnings.find((x) => x.code === "tenDayBlockPending");
    expect(w?.severity).toBe("info");
    expect(w?.params).toMatchObject({ year: 3 });
  });
});

describe("2026 summer leave (user example)", () => {
  // Korrik 27–31, Gusht 3–7, Shtator 2, 3, 4, 7, 8, 9 (2026)
  const s = settings({ startDate: "2024-01-01" });

  it("counts every listed weekday as one working day", () => {
    const list = [
      abs("annual", "2026-07-27", "2026-07-31"),
      abs("annual", "2026-08-03", "2026-08-07"),
      abs("annual", "2026-09-02", "2026-09-04"),
      abs("annual", "2026-09-07", "2026-09-09"),
    ];
    const r = calculate({ settings: s, absences: list, today: "2026-12-14" });
    expect(r.absences.map((a) => a.countedDays)).toEqual([5, 5, 3, 3]);
    expect(r.absences.every((a) => a.holidaysExcluded === 0)).toBe(true);
    const y2026 = r.years.find((y) => y.start === "2026-01-01")!;
    expect(y2026).toMatchObject({ entitled: 20, used: 16, remaining: 4 });
  });

  it("does not count the weekends inside continuous ranges", () => {
    const list = [
      abs("annual", "2026-07-27", "2026-08-07"), // 1–2 Aug is a weekend
      abs("annual", "2026-09-02", "2026-09-09"), // 5–6 Sep is a weekend
    ];
    const r = calculate({ settings: s, absences: list, today: "2026-12-14" });
    expect(r.absences.map((a) => a.calendarDays)).toEqual([12, 8]);
    expect(r.absences.map((a) => a.workingDays)).toEqual([10, 6]);
    expect(r.absences.map((a) => a.countedDays)).toEqual([10, 6]);
    // 27.07–07.08 is a block of 10 consecutive working days (Art. 37(5))
    expect(r.warnings.find((w) => w.code === "noTenDayBlock" || w.code === "tenDayBlockPending")).toBeUndefined();
  });

  it("counts the Saturdays too in a 6-day week", () => {
    const list = [abs("annual", "2026-09-02", "2026-09-09")];
    const r = calculate({ settings: settings({ startDate: "2024-01-01", workWeek: 6 }), absences: list, today: "2026-12-14" });
    expect(r.absences[0].countedDays).toBe(7); // + Saturday 05.09
  });
});
