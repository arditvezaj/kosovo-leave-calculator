import { describe, expect, it } from "vitest";
import { addMonths, dayOfWeek, formatDMY, fullMonthsBetween, isValidISO } from "./dates";

describe("dates", () => {
  it("formats as DD.MM.YYYY", () => {
    expect(formatDMY("2026-06-30")).toBe("30.06.2026");
  });
  it("clamps month ends", () => {
    expect(addMonths("2024-01-31", 1)).toBe("2024-02-29");
    expect(addMonths("2024-02-29", 12)).toBe("2025-02-28");
  });
  it("knows weekdays", () => {
    expect(dayOfWeek("2026-12-14")).toBe(1); // Monday
  });
  it("counts full months", () => {
    expect(fullMonthsBetween("2025-03-15", "2025-04-13")).toBe(0);
    expect(fullMonthsBetween("2025-03-15", "2025-04-14")).toBe(1);
    expect(fullMonthsBetween("2025-01-01", "2025-12-31")).toBe(12);
  });
  it("validates ISO dates", () => {
    expect(isValidISO("2025-02-29")).toBe(false);
    expect(isValidISO("2024-02-29")).toBe(true);
  });
});
