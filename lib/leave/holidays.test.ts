import { describe, expect, it } from "vitest";
import { addDays, makeISO } from "./dates";
import { getHoliday, MOVABLE_HOLIDAYS } from "./holidays";

/** Gregorian Easter Sunday (Meeus/Jones/Butcher). */
function westernEaster(y: number): string {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return makeISO(y, month, day);
}

/** Orthodox Easter Sunday (Meeus Julian), converted to Gregorian (+13 days in 1900–2099). */
function orthodoxEaster(y: number): string {
  const a = y % 4, b = y % 7, c = y % 19, d = (19 * c + 15) % 30, e = (2 * a + 4 * b - d + 34) % 7;
  const month = Math.floor((d + e + 114) / 31), day = ((d + e + 114) % 31) + 1;
  return addDays(makeISO(y, month, day), 13);
}

describe("holiday table", () => {
  it("has the right Easter Mondays for 2020–2035", () => {
    for (let y = 2020; y <= 2035; y++) {
      expect(MOVABLE_HOLIDAYS[y].catholicEasterMonday, `catholic ${y}`).toBe(addDays(westernEaster(y), 1));
      expect(MOVABLE_HOLIDAYS[y].orthodoxEasterMonday, `orthodox ${y}`).toBe(addDays(orthodoxEaster(y), 1));
    }
  });

  it("marks Bajram dates from 2027 on as estimated", () => {
    expect(getHoliday("2026-03-20")?.estimated).toBe(false);
    expect(getHoliday("2027-03-09")?.estimated).toBe(true);
  });

  it("moves weekend holidays to the next free working day (Art. 4)", () => {
    // 1 and 2 January 2022 were Saturday and Sunday
    expect(getHoliday("2022-01-03")?.substituteFor).toMatchObject({ key: "newYear", date: "2022-01-01" });
    expect(getHoliday("2022-01-04")?.substituteFor).toMatchObject({ key: "newYear2", date: "2022-01-02" });
    // Bajrami i Madh (Fitër Bajrami) 30.03.2025 was a Sunday
    expect(getHoliday("2025-03-31")?.substituteFor).toMatchObject({ key: "eidAlFitr" });
  });

  it("matches the official 2024 calendar substitutes", () => {
    expect(getHoliday("2024-01-08")?.substituteFor).toMatchObject({ key: "orthodoxChristmas" });
    expect(getHoliday("2024-02-19")?.substituteFor).toMatchObject({ key: "independenceDay" });
    expect(getHoliday("2024-06-17")?.substituteFor).toMatchObject({ key: "eidAlAdha" });
  });

  it("chains substitutes when the next day is already a holiday (May 2022)", () => {
    // 1 May 2022 (Sun) → Monday 2 May is Bajram → day off moves to 3 May
    expect(getHoliday("2022-05-02")?.holidays[0].key).toBe("eidAlFitr");
    expect(getHoliday("2022-05-03")?.substituteFor).toMatchObject({ key: "labourDay" });
  });

  it("gives one day when two holidays share a date", () => {
    const d = getHoliday("2025-04-21")!;
    expect(d.holidays.map((h) => h.key).sort()).toEqual(["catholicEaster", "orthodoxEaster"]);
    expect(getHoliday("2025-04-22")).toBeUndefined();
  });
});
