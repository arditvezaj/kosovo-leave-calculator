/**
 * Official holidays of the Republic of Kosovo, 2020–2035.
 *
 * Legal basis: Ligji Nr. 03/L-064 për Festat Zyrtare në Republikën e Kosovës
 * (GZ 30/2008), https://gzk.rks-gov.net/ActDetail.aspx?ActID=2539
 *
 * Art. 2.1 lists: Viti i Ri (1 and 2 January), Krishtlindjet Ortodokse (7 January),
 * Dita e Pavarësisë (17 February), Dita e Kushtetutës (9 April), Dita
 * Ndërkombëtare e Punës (1 May), Dita e Evropës (9 May), Pashkët Katolike and
 * Pashkët Ortodokse (Easter MONDAY), Bajrami i Madh and Bajrami i Vogël (first
 * day only), Krishtlindjet Katolike (25 December).
 *
 * Art. 4: when a holiday falls on a Saturday or Sunday, the following working
 * day(s) are days off. These substitute days are computed below, not stored.
 *
 * Moving dates:
 * - Easter Mondays: computed with the Meeus/Jones/Butcher (Gregorian) and Meeus
 *   Julian algorithms, then converted to the Gregorian calendar. These are
 *   exact; holidays.test.ts recomputes them to check this table.
 * - Bajrams. In Kosovo's official holiday calendars, "Bajrami i Madh" is
 *   Fitër Bajrami (Eid al-Fitr) and "Bajrami i Vogël" is Kurban Bajrami
 *   (Eid al-Adha). Dates are set each year by the Islamic Community of Kosovo
 *   (BIK) and published by the Government's holiday calendar.
 *   Sources for 2020–2026:
 *   - 2024, 2025: official government calendars
 *     https://bqk-kos.org/wp-content/uploads/2024/11/Kalendari-festave-zyrtare-_-2024.pdf
 *     https://bqk-kos.org/wp-content/uploads/2025/01/Kalendari-i-festave-2025.pdf
 *   - 2022, 2026: Ministry of Education school-calendar instructions
 *     (konsultimet.rks-gov.net), Kosovo news reports.
 *   - 2020, 2021, 2023: news reports and timeanddate.com; no official calendar found.
 *   - 2027: Diyanet 2027 calendar (Ramazan Bayramı 09.03, Kurban Bayramı 16.05).
 *   - 2028–2035: astronomical Hijri calendar, not confirmed.
 *   Dates from 2027 on are marked `estimated: true` and can move by ±1 day.
 */

import {
  addDays,
  dayOfWeek,
  makeISO,
  yearOf,
  type ISODate,
} from "./dates";

export type HolidayKey =
  | "newYear"
  | "newYear2"
  | "orthodoxChristmas"
  | "independenceDay"
  | "constitutionDay"
  | "labourDay"
  | "europeDay"
  | "catholicEaster"
  | "orthodoxEaster"
  | "eidAlFitr"
  | "eidAlAdha"
  | "catholicChristmas";

export const HOLIDAY_DATA_FIRST_YEAR = 2020;
export const HOLIDAY_DATA_LAST_YEAR = 2035;

interface MovableDate {
  date: ISODate;
  estimated?: boolean;
}

interface MovableYear {
  catholicEasterMonday: ISODate;
  orthodoxEasterMonday: ISODate;
  /** Bajrami i Madh (Fitër Bajrami, Eid al-Fitr). 2033 has two. */
  eidAlFitr: MovableDate[];
  /** Bajrami i Vogël (Kurban Bajrami, Eid al-Adha). */
  eidAlAdha: MovableDate[];
}

/** Hard-coded movable holidays. See the header comment for sources. */
export const MOVABLE_HOLIDAYS: Record<number, MovableYear> = {
  2020: { catholicEasterMonday: "2020-04-13", orthodoxEasterMonday: "2020-04-20", eidAlFitr: [{ date: "2020-05-24" }], eidAlAdha: [{ date: "2020-07-31" }] },
  2021: { catholicEasterMonday: "2021-04-05", orthodoxEasterMonday: "2021-05-03", eidAlFitr: [{ date: "2021-05-13" }], eidAlAdha: [{ date: "2021-07-20" }] },
  2022: { catholicEasterMonday: "2022-04-18", orthodoxEasterMonday: "2022-04-25", eidAlFitr: [{ date: "2022-05-02" }], eidAlAdha: [{ date: "2022-07-09" }] },
  2023: { catholicEasterMonday: "2023-04-10", orthodoxEasterMonday: "2023-04-17", eidAlFitr: [{ date: "2023-04-21" }], eidAlAdha: [{ date: "2023-06-28" }] },
  2024: { catholicEasterMonday: "2024-04-01", orthodoxEasterMonday: "2024-05-06", eidAlFitr: [{ date: "2024-04-10" }], eidAlAdha: [{ date: "2024-06-16" }] },
  2025: { catholicEasterMonday: "2025-04-21", orthodoxEasterMonday: "2025-04-21", eidAlFitr: [{ date: "2025-03-30" }], eidAlAdha: [{ date: "2025-06-06" }] },
  2026: { catholicEasterMonday: "2026-04-06", orthodoxEasterMonday: "2026-04-13", eidAlFitr: [{ date: "2026-03-20" }], eidAlAdha: [{ date: "2026-05-27" }] },
  2027: { catholicEasterMonday: "2027-03-29", orthodoxEasterMonday: "2027-05-03", eidAlFitr: [{ date: "2027-03-09", estimated: true }], eidAlAdha: [{ date: "2027-05-16", estimated: true }] },
  2028: { catholicEasterMonday: "2028-04-17", orthodoxEasterMonday: "2028-04-17", eidAlFitr: [{ date: "2028-02-26", estimated: true }], eidAlAdha: [{ date: "2028-05-05", estimated: true }] },
  2029: { catholicEasterMonday: "2029-04-02", orthodoxEasterMonday: "2029-04-09", eidAlFitr: [{ date: "2029-02-14", estimated: true }], eidAlAdha: [{ date: "2029-04-24", estimated: true }] },
  2030: { catholicEasterMonday: "2030-04-22", orthodoxEasterMonday: "2030-04-29", eidAlFitr: [{ date: "2030-02-04", estimated: true }], eidAlAdha: [{ date: "2030-04-13", estimated: true }] },
  2031: { catholicEasterMonday: "2031-04-14", orthodoxEasterMonday: "2031-04-14", eidAlFitr: [{ date: "2031-01-24", estimated: true }], eidAlAdha: [{ date: "2031-04-02", estimated: true }] },
  2032: { catholicEasterMonday: "2032-03-29", orthodoxEasterMonday: "2032-05-03", eidAlFitr: [{ date: "2032-01-14", estimated: true }], eidAlAdha: [{ date: "2032-03-22", estimated: true }] },
  2033: { catholicEasterMonday: "2033-04-18", orthodoxEasterMonday: "2033-04-25", eidAlFitr: [{ date: "2033-01-02", estimated: true }, { date: "2033-12-23", estimated: true }], eidAlAdha: [{ date: "2033-03-11", estimated: true }] },
  2034: { catholicEasterMonday: "2034-04-10", orthodoxEasterMonday: "2034-04-10", eidAlFitr: [{ date: "2034-12-12", estimated: true }], eidAlAdha: [{ date: "2034-03-01", estimated: true }] },
  2035: { catholicEasterMonday: "2035-03-26", orthodoxEasterMonday: "2035-04-30", eidAlFitr: [{ date: "2035-12-01", estimated: true }], eidAlAdha: [{ date: "2035-02-18", estimated: true }] },
};

/** Art. 2.1 fixed-date holidays as [month, day, key]. */
const FIXED_HOLIDAYS: ReadonlyArray<[number, number, HolidayKey]> = [
  [1, 1, "newYear"],
  [1, 2, "newYear2"],
  [1, 7, "orthodoxChristmas"],
  [2, 17, "independenceDay"],
  [4, 9, "constitutionDay"],
  [5, 1, "labourDay"],
  [5, 9, "europeDay"],
  [12, 25, "catholicChristmas"],
];

export interface HolidayEntry {
  key: HolidayKey;
  estimated: boolean;
}

export interface HolidayDay {
  date: ISODate;
  /** Holidays that fall on this date (can be two, e.g. both Easter Mondays). */
  holidays: HolidayEntry[];
  /** Set when this is a day off that replaces a holiday that fell on a weekend (Art. 4). */
  substituteFor?: { key: HolidayKey; date: ISODate; estimated: boolean };
  estimated: boolean;
}

function baseHolidays(year: number): Array<{ date: ISODate } & HolidayEntry> {
  const list: Array<{ date: ISODate } & HolidayEntry> = FIXED_HOLIDAYS.map(
    ([m, d, key]) => ({ date: makeISO(year, m, d), key, estimated: false }),
  );
  const mv = MOVABLE_HOLIDAYS[year];
  if (mv) {
    list.push({ date: mv.catholicEasterMonday, key: "catholicEaster", estimated: false });
    list.push({ date: mv.orthodoxEasterMonday, key: "orthodoxEaster", estimated: false });
    for (const e of mv.eidAlFitr) list.push({ date: e.date, key: "eidAlFitr", estimated: !!e.estimated });
    for (const e of mv.eidAlAdha) list.push({ date: e.date, key: "eidAlAdha", estimated: !!e.estimated });
  }
  return list;
}

function isSatOrSun(iso: ISODate): boolean {
  const d = dayOfWeek(iso);
  return d === 0 || d === 6;
}

let cache: Map<ISODate, HolidayDay> | null = null;

/**
 * All holiday days, including Art. 4 substitute days, for the covered years.
 * Rules used for substitutes (see docs/leave-rules.md):
 * - Art. 4 names Saturday and Sunday, so the rule uses Sat/Sun even for a
 *   6-day work week.
 * - Each weekend holiday gives one substitute day: the next Monday–Friday that
 *   is not already a holiday or a substitute day. So 1 Jan (Sat) and 2 Jan (Sun)
 *   give Monday 3 and Tuesday 4 January.
 * - Two holidays on the same date count as one day off (no extra day).
 */
export function getHolidayMap(): Map<ISODate, HolidayDay> {
  if (cache) return cache;
  const map = new Map<ISODate, HolidayDay>();
  for (let y = HOLIDAY_DATA_FIRST_YEAR; y <= HOLIDAY_DATA_LAST_YEAR; y++) {
    for (const h of baseHolidays(y)) {
      const existing = map.get(h.date);
      if (existing) {
        existing.holidays.push({ key: h.key, estimated: h.estimated });
        existing.estimated = existing.estimated && h.estimated;
      } else {
        map.set(h.date, {
          date: h.date,
          holidays: [{ key: h.key, estimated: h.estimated }],
          estimated: h.estimated,
        });
      }
    }
  }
  const weekendHolidays = [...map.values()]
    .filter((d) => isSatOrSun(d.date))
    .sort((a, b) => (a.date < b.date ? -1 : 1));
  for (const wh of weekendHolidays) {
    let candidate = addDays(wh.date, 1);
    while (isSatOrSun(candidate) || map.has(candidate)) {
      candidate = addDays(candidate, 1);
    }
    const first = wh.holidays[0];
    map.set(candidate, {
      date: candidate,
      holidays: [],
      substituteFor: { key: first.key, date: wh.date, estimated: wh.estimated },
      estimated: wh.estimated,
    });
  }
  cache = map;
  return map;
}

export function getHoliday(iso: ISODate): HolidayDay | undefined {
  return getHolidayMap().get(iso);
}

export function hasHolidayData(year: number): boolean {
  return year >= HOLIDAY_DATA_FIRST_YEAR && year <= HOLIDAY_DATA_LAST_YEAR;
}

export function holidaysInYear(year: number): HolidayDay[] {
  return [...getHolidayMap().values()]
    .filter((d) => yearOf(d.date) === year)
    .sort((a, b) => (a.date < b.date ? -1 : 1));
}
