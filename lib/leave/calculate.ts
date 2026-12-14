/**
 * Leave calculation engine. Pure functions only: no DOM, no storage, no clock.
 * "today" is always passed in.
 */

import {
  addDays,
  addMonths,
  addYears,
  calendarDaysInclusive,
  dayOfWeek,
  eachDay,
  fullMonthsBetween,
  makeISO,
  maxISO,
  minISO,
  toDayNumber,
  yearOf,
  type ISODate,
} from "./dates";
import { getHoliday, hasHolidayData } from "./holidays";
import {
  ANNUAL_LEAVE_BASE_DAYS,
  BEREAVEMENT_DAYS,
  BLOOD_DONATION_DAYS,
  CALENDAR_DEADLINE,
  CARRYOVER_MONTHS_DEFAULT,
  CHILD_BIRTH_DAYS,
  EXPIRY_WARNING_WINDOW_DAYS,
  HARMFUL_CONDITIONS_MIN_DAYS,
  MARRIAGE_DAYS,
  MATERNITY_EMPLOYER_MONTHS,
  MATERNITY_GOVERNMENT_MONTHS,
  MATERNITY_TOTAL_MONTHS,
  MEDICAL_CERTIFICATE_AFTER_DAYS,
  MIN_CONSECUTIVE_BLOCK_DAYS,
  PATERNITY_PAID_DAYS,
  PRORATA_DAYS_PER_MONTH,
  RIGHT_TO_USE_AFTER_MONTHS,
  SERVICE_BONUS_DAYS,
  SERVICE_BONUS_EVERY_YEARS,
  SICK_LEAVE_EMPLOYER_DAYS_PER_YEAR,
  SPECIAL_CATEGORY_BONUS_DAYS,
  WORK_INJURY_MAX_DAYS,
} from "./rules";
import {
  LEAVE_TYPES,
  type Absence,
  type AbsenceResult,
  type CalcInput,
  type CalcResult,
  type Charge,
  type EntitlementBreakdown,
  type LeaveType,
  type LeaveYear,
  type Settings,
  type TypeTotal,
  type Warning,
  type WorkWeek,
} from "./types";

export const DEFAULT_SETTINGS: Settings = {
  startDate: null,
  priorExperienceYears: 0,
  priorExperienceMonths: 0,
  motherChildUnder3: false,
  singleParent: false,
  disability: false,
  harmfulConditions: false,
  workWeek: 5,
  yearMode: "startDate",
  carryoverMonths: CARRYOVER_MONTHS_DEFAULT,
};

/** Types that replace annual leave on the days they overlap (Art. 34(2)). */
const ILLNESS_TYPES: ReadonlySet<LeaveType> = new Set(["sick", "workInjury"]);

/** Art. 39: maximum working days per event. */
const PER_EVENT_LIMITS: Partial<Record<LeaveType, number>> = {
  marriage: MARRIAGE_DAYS,
  bereavement: BEREAVEMENT_DAYS,
  childBirth: CHILD_BIRTH_DAYS,
  bloodDonation: BLOOD_DONATION_DAYS,
};

// ---------------------------------------------------------------------------
// Days
// ---------------------------------------------------------------------------

export function isWeekend(iso: ISODate, workWeek: WorkWeek): boolean {
  const d = dayOfWeek(iso);
  return d === 0 || (d === 6 && workWeek === 5);
}

/** A working day: not a weekend day for this work week, not a holiday or substitute day. */
export function isWorkingDay(iso: ISODate, workWeek: WorkWeek): boolean {
  return !isWeekend(iso, workWeek) && !getHoliday(iso);
}

export function countWorkingDays(start: ISODate, end: ISODate, workWeek: WorkWeek): number {
  if (end < start) return 0;
  let n = 0;
  for (const d of eachDay(start, end)) if (isWorkingDay(d, workWeek)) n++;
  return n;
}

/** Rounds to 2 decimals to avoid floating-point noise from half days. */
function r2(n: number): number {
  return Math.round(n * 100) / 100;
}

// ---------------------------------------------------------------------------
// Leave years and entitlement
// ---------------------------------------------------------------------------

/** Months of work experience completed before `date` (prior experience included). */
export function serviceMonthsBefore(settings: Settings, date: ISODate): number {
  const prior =
    Math.max(0, Math.floor(settings.priorExperienceYears || 0)) * 12 +
    Math.max(0, Math.floor(settings.priorExperienceMonths || 0));
  const start = settings.startDate!;
  const atEmployer = date > start ? fullMonthsBetween(start, addDays(date, -1)) : 0;
  return prior + atEmployer;
}

/**
 * Entitlement for a leave year [start, end].
 *
 * Art. 32(2) service bonus: counts the 5-year thresholds reached by the last
 * day of the leave year. If the threshold falls in the middle of the year, the
 * extra day applies to that whole year (assumption, see docs).
 */
export function entitlementFor(
  settings: Settings,
  yearStart: ISODate,
  yearEnd: ISODate,
  prorate: boolean,
): EntitlementBreakdown {
  // Months completed before the last day of the leave year: a threshold reached
  // on the first day of the next leave year belongs to that next year.
  const serviceMonths = serviceMonthsBefore(settings, yearEnd);
  const serviceYears = Math.floor(serviceMonths / 12);
  const serviceBonus =
    Math.floor(serviceYears / SERVICE_BONUS_EVERY_YEARS) * SERVICE_BONUS_DAYS;
  const specialBonus =
    settings.motherChildUnder3 || settings.singleParent || settings.disability
      ? SPECIAL_CATEGORY_BONUS_DAYS
      : 0;
  let full = ANNUAL_LEAVE_BASE_DAYS + serviceBonus + specialBonus;
  let harmfulMinimumApplied = false;
  if (settings.harmfulConditions && full < HARMFUL_CONDITIONS_MIN_DAYS) {
    full = HARMFUL_CONDITIONS_MIN_DAYS;
    harmfulMinimumApplied = true;
  }
  const breakdown: EntitlementBreakdown = {
    base: ANNUAL_LEAVE_BASE_DAYS,
    serviceBonus,
    serviceYears,
    specialBonus,
    harmfulMinimumApplied,
    fullEntitlement: full,
  };
  if (prorate) {
    breakdown.proratedMonths = fullMonthsBetween(yearStart, yearEnd);
  }
  return breakdown;
}

interface YearShell {
  index: number;
  start: ISODate;
  end: ISODate;
  usableFrom: ISODate;
  validUntil: ISODate;
  breakdown: EntitlementBreakdown;
  entitled: number;
}

/** Builds the leave years from the start date until `horizon` (inclusive). */
export function buildLeaveYears(settings: Settings, horizon: ISODate): YearShell[] {
  const start = settings.startDate;
  if (!start) return [];
  const rightFrom = addMonths(start, RIGHT_TO_USE_AFTER_MONTHS);
  const out: YearShell[] = [];

  if (settings.yearMode === "calendar") {
    const firstYear = yearOf(start);
    const lastYear = yearOf(maxISO(horizon, start));
    for (let y = firstYear; y <= lastYear; y++) {
      const ys = y === firstYear ? start : makeISO(y, 1, 1);
      const ye = makeISO(y, 12, 31);
      // Art. 36: the first calendar year is pro-rated at 1.5 days per full month,
      // unless employment started on 1 January.
      const prorate = y === firstYear && ys !== makeISO(y, 1, 1);
      const breakdown = entitlementFor(settings, ys, ye, prorate);
      const entitled = prorate
        ? Math.min(
            breakdown.fullEntitlement,
            (breakdown.proratedMonths ?? 0) * PRORATA_DAYS_PER_MONTH,
          )
        : breakdown.fullEntitlement;
      out.push({
        index: out.length + 1,
        start: ys,
        end: ye,
        usableFrom: y === firstYear ? rightFrom : ys,
        // Art. 37(6): 30 June of the following year.
        validUntil: makeISO(y + 1, CALENDAR_DEADLINE.month, CALENDAR_DEADLINE.day),
        breakdown,
        entitled: r2(entitled),
      });
    }
    return out;
  }

  const carry = Math.max(0, Math.floor(settings.carryoverMonths ?? CARRYOVER_MONTHS_DEFAULT));
  for (let i = 0; ; i++) {
    const ys = addYears(start, i);
    if (ys > horizon && i > 0) break;
    const next = addYears(start, i + 1);
    const ye = addDays(next, -1);
    const breakdown = entitlementFor(settings, ys, ye, false);
    out.push({
      index: i + 1,
      start: ys,
      end: ye,
      usableFrom: i === 0 ? rightFrom : ys,
      validUntil: addDays(addMonths(next, carry), -1),
      breakdown,
      entitled: breakdown.fullEntitlement,
    });
    if (i > 500) break; // safety
  }
  return out;
}

// ---------------------------------------------------------------------------
// Maternity helper
// ---------------------------------------------------------------------------

export interface MaternityPhase {
  phase: "employer" | "government" | "unpaid";
  start: ISODate;
  end: ISODate;
}

/** Art. 49: splits a maternity leave that starts on `start` into its three phases. */
export function maternityPhases(start: ISODate): MaternityPhase[] {
  const p1End = addDays(addMonths(start, MATERNITY_EMPLOYER_MONTHS), -1);
  const p2End = addDays(addMonths(start, MATERNITY_EMPLOYER_MONTHS + MATERNITY_GOVERNMENT_MONTHS), -1);
  const p3End = addDays(addMonths(start, MATERNITY_TOTAL_MONTHS), -1);
  return [
    { phase: "employer", start, end: p1End },
    { phase: "government", start: addDays(p1End, 1), end: p2End },
    { phase: "unpaid", start: addDays(p2End, 1), end: p3End },
  ];
}

// ---------------------------------------------------------------------------
// Main calculation
// ---------------------------------------------------------------------------

export function emptyResult(): CalcResult {
  return {
    years: [],
    absences: [],
    totals: [],
    summary: {
      entitled: 0,
      used: 0,
      remaining: 0,
      expired: 0,
      overdrawn: 0,
      nextDeadline: null,
      earnedSoFarCurrentYear: 0,
      payableIfEndedToday: 0,
      rightToUseFrom: "",
    },
    warnings: [],
  };
}

export function calculate(input: CalcInput): CalcResult {
  const { settings, today } = input;
  const start = settings.startDate;
  if (!start) return emptyResult();
  const workWeek = settings.workWeek;
  const warnings: Warning[] = [];
  const rightToUseFrom = addMonths(start, RIGHT_TO_USE_AFTER_MONTHS);

  // Valid absences only, in a stable order.
  const absences = [...input.absences].sort((a, b) =>
    a.start === b.start ? (a.id < b.id ? -1 : 1) : a.start < b.start ? -1 : 1,
  );

  const results = new Map<string, AbsenceResult>();
  let horizon = today;
  for (const a of absences) {
    const res: AbsenceResult = {
      absence: a,
      calendarDays: 0,
      workingDays: 0,
      holidaysExcluded: 0,
      sickDaysExcluded: 0,
      countedDays: 0,
      charges: [],
      warnings: [],
    };
    results.set(a.id, res);
    if (a.end < a.start) {
      res.warnings.push({ code: "endBeforeStart", severity: "error", absenceId: a.id });
      continue;
    }
    if (a.start < start) {
      res.warnings.push({ code: "beforeStartDate", severity: "warning", absenceId: a.id });
    }
    horizon = maxISO(horizon, a.end);
    res.calendarDays = calendarDaysInclusive(a.start, a.end);
    let missingYear: number | null = null;
    for (const d of eachDay(maxISO(a.start, start), a.end)) {
      const y = yearOf(d);
      if (!hasHolidayData(y)) missingYear = y;
      if (isWeekend(d, workWeek)) continue;
      const hol = getHoliday(d);
      if (hol) {
        res.holidaysExcluded++;
        if (hol.estimated) {
          res.warnings.push({ code: "estimatedHoliday", severity: "info", params: { date: d }, absenceId: a.id });
        }
        continue;
      }
      res.workingDays++;
    }
    if (missingYear !== null) {
      res.warnings.push({ code: "noHolidayData", severity: "warning", params: { year: missingYear }, absenceId: a.id });
    }
  }

  // Days covered by illness (Art. 34(2)).
  const illnessDays = new Set<ISODate>();
  // Days covered by other non-annual types (for overlap warnings).
  const otherDays = new Set<ISODate>();
  for (const a of absences) {
    if (a.type === "annual" || a.end < a.start) continue;
    const target = ILLNESS_TYPES.has(a.type) ? illnessDays : otherDays;
    for (const d of eachDay(a.start, a.end)) target.add(d);
  }

  // Annual leave days to charge, chronologically.
  const annualDays: Array<{ date: ISODate; absenceId: string }> = [];
  const seen = new Set<ISODate>();
  for (const a of absences) {
    if (a.type !== "annual" || a.end < a.start) continue;
    const res = results.get(a.id)!;
    let overlapOther = false;
    let duplicate = false;
    for (const d of eachDay(maxISO(a.start, start), a.end)) {
      if (!isWorkingDay(d, workWeek)) continue;
      if (illnessDays.has(d)) {
        res.sickDaysExcluded++;
        continue;
      }
      if (seen.has(d)) {
        duplicate = true;
        continue;
      }
      if (otherDays.has(d)) overlapOther = true;
      seen.add(d);
      annualDays.push({ date: d, absenceId: a.id });
    }
    if (overlapOther || duplicate) {
      res.warnings.push({ code: "overlapOther", severity: "warning", absenceId: a.id });
    }
  }
  annualDays.sort((x, y) => (x.date < y.date ? -1 : x.date > y.date ? 1 : 0));

  // Leave years.
  const shells = buildLeaveYears(settings, horizon);
  const remainingBal = shells.map((s) => s.entitled);
  const used = shells.map(() => 0);
  const usedToToday = shells.map(() => 0);
  const overdrawn = shells.map(() => 0);
  const yearIndexOfDate = (d: ISODate): number => {
    for (let i = 0; i < shells.length; i++) {
      if (d >= shells[i].start && d <= shells[i].end) return i;
    }
    return shells.length - 1;
  };

  // FIFO allocation: each day takes from the oldest balance that is still valid.
  const chargeMap = new Map<string, Map<string, Charge>>();
  const addCharge = (absenceId: string, yi: number, days: number, overdraft: boolean) => {
    let m = chargeMap.get(absenceId);
    if (!m) chargeMap.set(absenceId, (m = new Map()));
    const key = `${yi}:${overdraft}`;
    const c = m.get(key);
    if (c) c.days = r2(c.days + days);
    else m.set(key, { yearIndex: shells[yi].index, days, overdraft });
  };
  const beforeSix = new Set<string>();
  const overBalance = new Map<string, number>();
  for (const { date, absenceId } of annualDays) {
    if (date < rightToUseFrom) beforeSix.add(absenceId);
    let need = 1;
    for (let i = 0; i < shells.length && need > 0; i++) {
      const s = shells[i];
      if (date < s.start || date > s.validUntil) continue;
      const take = Math.min(need, remainingBal[i]);
      if (take <= 0) continue;
      remainingBal[i] = r2(remainingBal[i] - take);
      used[i] = r2(used[i] + take);
      if (date <= today) usedToToday[i] = r2(usedToToday[i] + take);
      need = r2(need - take);
      addCharge(absenceId, i, take, false);
    }
    if (need > 0) {
      const yi = yearIndexOfDate(date);
      used[yi] = r2(used[yi] + need);
      if (date <= today) usedToToday[yi] = r2(usedToToday[yi] + need);
      overdrawn[yi] = r2(overdrawn[yi] + need);
      addCharge(absenceId, yi, need, true);
      overBalance.set(absenceId, r2((overBalance.get(absenceId) ?? 0) + need));
    }
  }

  for (const [id, res] of results) {
    const m = chargeMap.get(id);
    if (m) {
      res.charges = [...m.values()].sort((a, b) => a.yearIndex - b.yearIndex || Number(a.overdraft) - Number(b.overdraft));
      res.countedDays = r2(res.charges.reduce((s, c) => s + c.days, 0));
    }
    if (beforeSix.has(id)) {
      res.warnings.push({ code: "beforeSixMonths", severity: "warning", params: { date: rightToUseFrom }, absenceId: id });
    }
    const ob = overBalance.get(id);
    if (ob) {
      res.warnings.push({ code: "overBalance", severity: "error", params: { days: ob }, absenceId: id });
    }
  }

  // Finalise years.
  const years: LeaveYear[] = shells.map((s, i) => {
    const isExpired = today > s.validUntil;
    const left = r2(s.entitled - used[i]);
    return {
      index: s.index,
      start: s.start,
      end: s.end,
      usableFrom: s.usableFrom,
      validUntil: s.validUntil,
      entitled: s.entitled,
      breakdown: s.breakdown,
      used: used[i],
      overdrawn: overdrawn[i],
      remaining: isExpired ? Math.min(0, left) : left,
      expired: isExpired ? Math.max(0, left) : 0,
      status: today < s.start ? "future" : today > s.end ? "past" : "current",
      isExpired,
    };
  });

  // Art. 37(5): at least one block of 10 consecutive working days per leave year.
  const annualSet = new Set(annualDays.map((d) => d.date));
  for (const y of years) {
    if (y.status === "future") continue;
    const hasLeave = annualDays.some((d) => d.date >= y.start && d.date <= y.end);
    if (!hasLeave && y.status !== "current") continue;
    if (y.entitled < MIN_CONSECUTIVE_BLOCK_DAYS) continue;
    const best = longestBlock(y.start, y.end, annualSet, workWeek);
    if (best >= MIN_CONSECUTIVE_BLOCK_DAYS) continue;
    warnings.push({
      code: y.status === "past" ? "noTenDayBlock" : "tenDayBlockPending",
      severity: y.status === "past" ? "warning" : "info",
      params: { year: y.index, longest: best },
    });
  }

  // Days about to expire.
  for (const y of years) {
    if (y.isExpired || y.remaining <= 0) continue;
    const daysLeft = toDayNumber(y.validUntil) - toDayNumber(today);
    if (daysLeft >= 0 && daysLeft <= EXPIRY_WARNING_WINDOW_DAYS) {
      warnings.push({
        code: "aboutToExpire",
        severity: "warning",
        params: { days: y.remaining, date: y.validUntil, year: y.index },
      });
    }
  }

  // Other leave types: totals and limits.
  const totals = computeTotals(absences, results, start, workWeek);
  const sickByYear = totals.find((t) => t.type === "sick")?.byYear ?? [];
  for (const { year, days } of sickByYear) {
    if (days > SICK_LEAVE_EMPLOYER_DAYS_PER_YEAR) {
      warnings.push({
        code: "sickOverLimit",
        severity: "warning",
        params: { year, days, limit: SICK_LEAVE_EMPLOYER_DAYS_PER_YEAR, over: days - SICK_LEAVE_EMPLOYER_DAYS_PER_YEAR },
      });
    }
  }
  for (const a of absences) {
    const res = results.get(a.id)!;
    if (a.end < a.start) continue;
    if (a.type === "sick" && res.calendarDays > MEDICAL_CERTIFICATE_AFTER_DAYS) {
      res.warnings.push({ code: "medicalCertificate", severity: "info", params: { days: MEDICAL_CERTIFICATE_AFTER_DAYS }, absenceId: a.id });
    }
    const limit = PER_EVENT_LIMITS[a.type];
    if (limit !== undefined && res.workingDays > limit) {
      res.warnings.push({ code: "perEventLimit", severity: "warning", params: { limit, days: res.workingDays }, absenceId: a.id });
    }
    if (a.type === "workInjury" && res.workingDays > WORK_INJURY_MAX_DAYS) {
      res.warnings.push({ code: "workInjuryRange", severity: "warning", params: { max: WORK_INJURY_MAX_DAYS }, absenceId: a.id });
    }
    if (a.type === "maternity" && a.end > addDays(addMonths(a.start, MATERNITY_TOTAL_MONTHS), -1)) {
      res.warnings.push({ code: "maternityTooLong", severity: "warning", params: { months: MATERNITY_TOTAL_MONTHS }, absenceId: a.id });
    }
    if (a.type === "paternity" && res.workingDays > PATERNITY_PAID_DAYS) {
      res.warnings.push({ code: "paternityUnpaidPart", severity: "info", params: { paid: PATERNITY_PAID_DAYS, unpaid: res.workingDays - PATERNITY_PAID_DAYS }, absenceId: a.id });
    }
    if (a.type === "unpaid") {
      res.warnings.push({ code: "unpaidSuspendsRights", severity: "info", absenceId: a.id });
    }
  }

  // Summary.
  const active = years.filter((y) => !y.isExpired);
  const current = years.find((y) => y.status === "current");
  let earnedSoFar = 0;
  let payable = 0;
  for (let i = 0; i < years.length; i++) {
    const y = years[i];
    if (y.isExpired || y.status === "future") continue;
    if (y.status === "current") {
      // Art. 36: 1.5 days per full month worked in the current leave year.
      const months = fullMonthsBetween(y.start, today);
      earnedSoFar = r2(Math.min(y.entitled, months * PRORATA_DAYS_PER_MONTH));
      payable += Math.max(0, earnedSoFar - usedToToday[i]);
    } else {
      payable += Math.max(0, y.entitled - usedToToday[i]);
    }
  }
  if (current === undefined) earnedSoFar = 0;

  let nextDeadline: CalcResult["summary"]["nextDeadline"] = null;
  for (const y of [...active].sort((a, b) => (a.validUntil < b.validUntil ? -1 : 1))) {
    if (y.remaining <= 0 || y.status === "future") continue;
    if (!nextDeadline) nextDeadline = { date: y.validUntil, days: y.remaining };
    else if (nextDeadline.date === y.validUntil) nextDeadline.days = r2(nextDeadline.days + y.remaining);
  }

  const allWarnings = [
    ...warnings,
    ...[...results.values()].flatMap((r) => dedupeWarnings(r.warnings)),
  ];
  for (const r of results.values()) r.warnings = dedupeWarnings(r.warnings);

  return {
    years,
    absences: absences.map((a) => results.get(a.id)!),
    totals,
    summary: {
      entitled: r2(years.reduce((s, y) => s + y.entitled, 0)),
      used: r2(years.reduce((s, y) => s + y.used, 0)),
      remaining: r2(active.reduce((s, y) => s + y.remaining, 0)),
      expired: r2(years.reduce((s, y) => s + y.expired, 0)),
      overdrawn: r2(years.reduce((s, y) => s + y.overdrawn, 0)),
      nextDeadline,
      earnedSoFarCurrentYear: earnedSoFar,
      payableIfEndedToday: r2(payable),
      rightToUseFrom,
    },
    warnings: allWarnings,
  };
}

/** Longest run of annual-leave working days in [start, end]; non-working days do not break a run. */
export function longestBlock(
  start: ISODate,
  end: ISODate,
  annualDays: ReadonlySet<ISODate>,
  workWeek: WorkWeek,
): number {
  let best = 0;
  let run = 0;
  for (const d of eachDay(start, end)) {
    if (!isWorkingDay(d, workWeek)) continue;
    if (annualDays.has(d)) {
      run++;
      if (run > best) best = run;
    } else {
      run = 0;
    }
  }
  return best;
}

function computeTotals(
  absences: Absence[],
  results: Map<string, AbsenceResult>,
  employmentStart: ISODate,
  workWeek: WorkWeek,
): TypeTotal[] {
  const totals: TypeTotal[] = [];
  for (const type of LEAVE_TYPES) {
    if (type === "annual") continue;
    const list = absences.filter((a) => a.type === type && a.end >= a.start);
    const byYear = new Map<number, number>();
    let workingDays = 0;
    let calendarDays = 0;
    for (const a of list) {
      const r = results.get(a.id)!;
      workingDays += r.workingDays;
      calendarDays += r.calendarDays;
      // Split working days by calendar year (Art. 59(1) limit is per year).
      const from = maxISO(a.start, employmentStart);
      if (from > a.end) continue;
      for (let y = yearOf(from); y <= yearOf(a.end); y++) {
        const s = maxISO(from, makeISO(y, 1, 1));
        const e = minISO(a.end, makeISO(y, 12, 31));
        byYear.set(y, (byYear.get(y) ?? 0) + countWorkingDays(s, e, workWeek));
      }
    }
    totals.push({
      type,
      workingDays,
      calendarDays,
      count: list.length,
      byYear: [...byYear.entries()].sort((a, b) => a[0] - b[0]).map(([year, days]) => ({ year, days })),
    });
  }
  return totals;
}

function dedupeWarnings(list: Warning[]): Warning[] {
  const seen = new Set<string>();
  return list.filter((w) => {
    const k = `${w.code}|${w.absenceId ?? ""}|${JSON.stringify(w.params ?? {})}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}
