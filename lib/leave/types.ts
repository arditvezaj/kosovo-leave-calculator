import type { ISODate } from "./dates";

export type LeaveType =
  | "annual"
  | "sick"
  | "workInjury"
  | "marriage"
  | "bereavement"
  | "childBirth"
  | "bloodDonation"
  | "maternity"
  | "paternity"
  | "unpaid"
  | "other";

export const LEAVE_TYPES: readonly LeaveType[] = [
  "annual",
  "sick",
  "workInjury",
  "marriage",
  "bereavement",
  "childBirth",
  "bloodDonation",
  "maternity",
  "paternity",
  "unpaid",
  "other",
];

export type YearMode = "startDate" | "calendar";
export type WorkWeek = 5 | 6;

export interface Settings {
  /** Start of employment (required for any calculation). */
  startDate: ISODate | null;
  /** Prior work experience before this employer. */
  priorExperienceYears: number;
  priorExperienceMonths: number;
  /** Art. 32(4): mother with a child under 3. */
  motherChildUnder3: boolean;
  /** Art. 32(4): single parent. */
  singleParent: boolean;
  /** Art. 32(4): person with disabilities. */
  disability: boolean;
  /** Art. 32(3): job with harmful conditions. */
  harmfulConditions: boolean;
  workWeek: WorkWeek;
  /** "startDate": leave years count from the start date; "calendar": by the law (calendar years). */
  yearMode: YearMode;
  /** Months after a leave year ends before unused days expire (startDate mode). */
  carryoverMonths: number;
}

export interface Absence {
  id: string;
  type: LeaveType;
  start: ISODate;
  end: ISODate;
  note?: string;
}

export interface CalcInput {
  settings: Settings;
  absences: Absence[];
  today: ISODate;
}

export interface EntitlementBreakdown {
  base: number;
  serviceBonus: number;
  /** Service years (prior + this employer) reached by the end of the leave year. */
  serviceYears: number;
  specialBonus: number;
  /** True when the harmful-conditions minimum (30) raised the total. */
  harmfulMinimumApplied: boolean;
  /** Set when the year is pro-rated (calendar mode, first year). */
  proratedMonths?: number;
  fullEntitlement: number;
}

export type YearStatus = "past" | "current" | "future";

export interface LeaveYear {
  /** 1-based. */
  index: number;
  start: ISODate;
  end: ISODate;
  /** First day the balance may be used (Art. 35: after 6 months for the first year). */
  usableFrom: ISODate;
  /** Last day the balance may be used. */
  validUntil: ISODate;
  entitled: number;
  breakdown: EntitlementBreakdown;
  used: number;
  /** Days that could not be covered by any balance and were charged here anyway. */
  overdrawn: number;
  remaining: number;
  expired: number;
  status: YearStatus;
  isExpired: boolean;
}

export interface Charge {
  yearIndex: number;
  days: number;
  /** True when the day was charged although no balance was left. */
  overdraft: boolean;
}

export interface AbsenceResult {
  absence: Absence;
  calendarDays: number;
  /** Working days in the range (weekends and holidays excluded). */
  workingDays: number;
  /** Holidays on working days that were not counted (Art. 34(1)). */
  holidaysExcluded: number;
  /** Annual leave days replaced by sick leave (Art. 34(2)). */
  sickDaysExcluded: number;
  /** Days actually charged as annual leave. */
  countedDays: number;
  charges: Charge[];
  warnings: Warning[];
}

export type WarningCode =
  | "beforeSixMonths"
  | "overBalance"
  | "noTenDayBlock"
  | "tenDayBlockPending"
  | "sickOverLimit"
  | "medicalCertificate"
  | "aboutToExpire"
  | "perEventLimit"
  | "workInjuryRange"
  | "maternityTooLong"
  | "paternityUnpaidPart"
  | "unpaidSuspendsRights"
  | "beforeStartDate"
  | "endBeforeStart"
  | "noHolidayData"
  | "estimatedHoliday"
  | "overlapOther";

export interface Warning {
  code: WarningCode;
  severity: "info" | "warning" | "error";
  params?: Record<string, string | number>;
  absenceId?: string;
}

export interface TypeTotal {
  type: LeaveType;
  workingDays: number;
  calendarDays: number;
  count: number;
  /** Working days per calendar year. */
  byYear: Array<{ year: number; days: number }>;
}

export interface Summary {
  entitled: number;
  used: number;
  remaining: number;
  expired: number;
  overdrawn: number;
  nextDeadline: { date: ISODate; days: number } | null;
  /** Art. 36: 1.5 days per full month in the current leave year, capped at its entitlement. */
  earnedSoFarCurrentYear: number;
  /** Art. 32(5), 38: days that would be paid out if employment ended today. */
  payableIfEndedToday: number;
  /** Art. 35: the date the right to use annual leave starts. */
  rightToUseFrom: ISODate;
}

export interface CalcResult {
  years: LeaveYear[];
  absences: AbsenceResult[];
  totals: TypeTotal[];
  summary: Summary;
  warnings: Warning[];
}
