"use client";

import { useState } from "react";
import { fmtDate, t } from "@/lib/i18n";
import { isWeekend } from "@/lib/leave/calculate";
import { addDays, dayOfWeek, daysInMonth, makeISO, yearOf, type ISODate } from "@/lib/leave/dates";
import { getHoliday, type HolidayDay } from "@/lib/leave/holidays";
import type { Absence, WorkWeek } from "@/lib/leave/types";
import { IconChevronLeft, IconChevronRight } from "./icons";

type Kind = "holiday" | "weekend" | "sick" | "annual" | "other" | null;

function holidayName(h: HolidayDay): string {
  const est = h.estimated ? ` ${t.holidayEstimated}` : "";
  if (h.substituteFor) {
    return t.holidaySubstitute(t.holidays[h.substituteFor.key], fmtDate(h.substituteFor.date)) + est;
  }
  return h.holidays.map((x) => t.holidays[x.key]).join(" / ") + est;
}

interface Props {
  today: ISODate;
  absences: Absence[];
  workWeek: WorkWeek;
}

export function CalendarView({ today, absences, workWeek }: Props) {
  const c = t.calendar;
  // Months counted from the current month; 0 = this month.
  const [offset, setOffset] = useState(0);
  const base = today.slice(0, 8) + "01";
  const monthStart = (() => {
    const [y, m] = [yearOf(base), Number(base.slice(5, 7))];
    const total = y * 12 + (m - 1) + offset;
    return makeISO(Math.floor(total / 12), (total % 12) + 1, 1);
  })();
  const year = yearOf(monthStart);
  const month = Number(monthStart.slice(5, 7));
  const nDays = daysInMonth(year, month);
  const lead = (dayOfWeek(monthStart) + 6) % 7; // Monday first

  const classify = (d: ISODate): { kind: Kind; label: string } => {
    const parts: string[] = [];
    const hol = getHoliday(d);
    const covering = absences.filter((a) => a.start <= d && a.end >= d);
    for (const a of covering) parts.push(t.leaveTypes[a.type].label);
    if (hol) return { kind: "holiday", label: [holidayName(hol), ...parts].join("; ") };
    if (isWeekend(d, workWeek)) return { kind: "weekend", label: [c.weekend, ...parts].join("; ") };
    if (covering.some((a) => a.type === "sick" || a.type === "workInjury")) return { kind: "sick", label: parts.join("; ") };
    if (covering.some((a) => a.type === "annual")) return { kind: "annual", label: parts.join("; ") };
    if (covering.length) return { kind: "other", label: parts.join("; ") };
    return { kind: null, label: "" };
  };

  const cells: Array<ISODate | null> = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: nDays }, (_, i) => addDays(monthStart, i)),
  ];
  while (cells.length % 7) cells.push(null);
  const weeks: Array<Array<ISODate | null>> = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));

  const title = `${c.months[month - 1]} ${year}`;

  return (
    <section aria-labelledby="calendar-title" className="card flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="calendar-title" className="section-title">
          {c.title} <span className="text-muted font-normal">·</span> <span aria-live="polite">{title}</span>
        </h2>
        <div className="flex items-center gap-1">
          <button type="button" className="icon-btn" onClick={() => setOffset((o) => o - 1)} aria-label={c.prev}>
            <IconChevronLeft />
          </button>
          <button type="button" className="btn btn-sm" onClick={() => setOffset(0)} disabled={offset === 0}>
            {c.today}
          </button>
          <button type="button" className="icon-btn" onClick={() => setOffset((o) => o + 1)} aria-label={c.next}>
            <IconChevronRight />
          </button>
        </div>
      </div>

      <table className="calendar" aria-labelledby="calendar-title">
        <thead>
          <tr>
            {c.weekdaysShort.map((d, i) => (
              <th key={d} scope="col">
                <abbr title={c.weekdaysLong[i]}>{d}</abbr>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((w, wi) => (
            <tr key={wi}>
              {w.map((d, di) => {
                if (!d) return <td key={di} />;
                const { kind, label } = classify(d);
                const full = `${fmtDate(d)}${label ? `: ${label}` : ""}`;
                return (
                  <td key={di} className={`${kind ? `cal-${kind}` : ""} ${d === today ? "cal-today" : ""}`} title={full}>
                    <span aria-hidden="true">{Number(d.slice(8))}</span>
                    <span className="sr-only">{full}</span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="flex flex-wrap gap-3 text-xs" aria-label={c.legend}>
        <li className="flex items-center gap-1"><span className="legend cal-annual" aria-hidden="true" />{c.annual}</li>
        <li className="flex items-center gap-1"><span className="legend cal-sick" aria-hidden="true" />{c.sick}</li>
        <li className="flex items-center gap-1"><span className="legend cal-other" aria-hidden="true" />{c.otherLeave}</li>
        <li className="flex items-center gap-1"><span className="legend cal-holiday" aria-hidden="true" />{c.holiday}</li>
        <li className="flex items-center gap-1"><span className="legend cal-weekend" aria-hidden="true" />{c.weekend}</li>
      </ul>
    </section>
  );
}
