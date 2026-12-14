"use client";

import { fmtDate, fmtDays, fmtNum, t } from "@/lib/i18n";
import type { CalcResult, LeaveType, LeaveYear, TypeTotal, Warning } from "@/lib/leave/types";
import { IconAlert, IconCalendar, IconClock, IconError, IconInfo, IconSun } from "./icons";

/** Renders a warning in the active language, formatting dates and numbers. */
export function warningText(w: Warning): string {
  const p: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(w.params ?? {})) {
    if (k === "date" && typeof v === "string") p[k] = fmtDate(v);
    else if (typeof v === "number") p[k] = fmtNum(v);
    else p[k] = v;
  }
  return t.warnings.messages[w.code](p);
}

const severityIcon = { info: IconInfo, warning: IconAlert, error: IconError } as const;

export function WarningItem({ w, context }: { w: Warning; context?: string }) {
  const Icon = severityIcon[w.severity];
  return (
    <li className={`alert alert-${w.severity}`}>
      <Icon className="mt-0.5 size-4 shrink-0" />
      <span>
        <span className="sr-only">{t.warnings.severity[w.severity]}: </span>
        {context ? <span className="font-semibold">{context}: </span> : null}
        {warningText(w)}
      </span>
    </li>
  );
}

/** Colour family per leave type, used for chips and the calendar. */
export function typeTone(type: LeaveType): "annual" | "sick" | "other" {
  if (type === "annual") return "annual";
  if (type === "sick" || type === "workInjury") return "sick";
  return "other";
}

export function SummaryCards({ result }: { result: CalcResult }) {
  const s = result.summary;
  const tt = t.summary;
  const current = result.years.find((y) => y.status === "current");
  const pct = current && current.entitled > 0 ? Math.min(100, Math.max(0, (current.used / current.entitled) * 100)) : 0;

  const tiles: Array<{ label: string; value: number; tone: string }> = [
    { label: tt.entitled, value: s.entitled, tone: "stat-neutral" },
    { label: tt.used, value: s.used, tone: "stat-annual" },
    { label: tt.remaining, value: s.remaining, tone: s.remaining < 0 ? "stat-danger" : "stat-success" },
    { label: tt.expired, value: s.expired, tone: s.expired > 0 ? "stat-danger" : "stat-neutral" },
  ];

  return (
    <section aria-labelledby="summary-title" className="flex flex-col gap-4">
      <h2 id="summary-title" className="sr-only">
        {tt.title}
      </h2>

      <dl className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {tiles.map((c) => (
          <div key={c.label} className={`stat ${c.tone}`}>
            <dt className="text-xs font-medium uppercase tracking-wide opacity-80">{c.label}</dt>
            <dd className="mt-1 flex items-baseline gap-1">
              <span className="text-3xl font-bold tabular-nums sm:text-4xl">{fmtNum(c.value)}</span>
              <span className="text-sm opacity-80">{t.common.daysUnit}</span>
            </dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-3 sm:gap-4 lg:grid-cols-2">
        <div className={`card flex items-center gap-4 ${s.nextDeadline ? "deadline-active" : ""}`}>
          <span className="section-icon section-icon-lg">
            <IconClock />
          </span>
          <div className="min-w-0">
            <p className="text-sm text-muted">{tt.nextDeadline}</p>
            <p className="text-lg font-semibold leading-snug">
              {s.nextDeadline ? tt.nextDeadlineText(fmtNum(s.nextDeadline.days), fmtDate(s.nextDeadline.date)) : tt.noDeadline}
            </p>
          </div>
        </div>

        {current ? (
          <div className="card flex flex-col justify-center gap-2">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-sm text-muted">{tt.currentYear(current.index)}</p>
              <p className="text-sm font-medium tabular-nums">
                {tt.currentYearUsage(fmtNum(current.used), fmtNum(current.entitled))}
              </p>
            </div>
            <div
              className="progress"
              role="progressbar"
              aria-label={tt.currentYear(current.index)}
              aria-valuemin={0}
              aria-valuemax={current.entitled}
              aria-valuenow={current.used}
              aria-valuetext={tt.currentYearUsage(fmtNum(current.used), fmtNum(current.entitled))}
            >
              <span style={{ width: `${pct}%` }} className={current.remaining < 0 ? "bg-rose-500" : undefined} />
            </div>
            <p className="text-xs text-muted tabular-nums">
              {fmtDate(current.start)} – {fmtDate(current.end)}
            </p>
          </div>
        ) : null}
      </div>

      <details className="card group p-0">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 p-4 text-sm font-medium [&::-webkit-details-marker]:hidden">
          {tt.details}
          <span className="text-muted transition-transform group-open:rotate-180">▾</span>
        </summary>
        <dl className="grid grid-cols-1 gap-x-6 gap-y-2 border-t border-line p-4 text-sm sm:grid-cols-[1fr_auto]">
          <dt className="text-muted">{tt.rightFrom}</dt>
          <dd className="font-semibold tabular-nums">{fmtDate(s.rightToUseFrom)}</dd>
          <dt className="text-muted">{tt.earnedSoFar}</dt>
          <dd className="font-semibold tabular-nums">{fmtDays(s.earnedSoFarCurrentYear)}</dd>
          <dt className="text-muted">{tt.payable}</dt>
          <dd className="font-semibold tabular-nums">{fmtDays(s.payableIfEndedToday)}</dd>
          {s.overdrawn > 0 ? (
            <>
              <dt className="text-muted">{tt.overdrawn}</dt>
              <dd className="font-semibold tabular-nums text-rose-600 dark:text-rose-400">{fmtDays(s.overdrawn)}</dd>
            </>
          ) : null}
        </dl>
      </details>
    </section>
  );
}

function breakdownText(y: LeaveYear): string {
  const b = y.breakdown;
  return t.years.breakdown({
    base: b.base,
    service: b.serviceBonus,
    years: b.serviceYears,
    special: b.specialBonus,
    harmful: b.harmfulMinimumApplied,
    prorated: b.proratedMonths,
    full: fmtNum(b.fullEntitlement),
  });
}

function StatusBadge({ y }: { y: LeaveYear }) {
  if (y.status === "current") return <span className="chip chip-annual">{t.years.current}</span>;
  if (y.status === "future") return <span className="chip">{t.years.future}</span>;
  return null;
}

export function YearTable({ years }: { years: LeaveYear[] }) {
  const y = t.years;
  const ordered = [...years].reverse(); // newest first
  return (
    <section aria-labelledby="years-title" className="flex flex-col gap-3">
      <h2 id="years-title" className="section-title">
        <span className="section-icon"><IconSun /></span>
        {y.title}
      </h2>

      {/* Phones: one card per year */}
      <ul className="flex flex-col gap-3 md:hidden" aria-label={y.caption}>
        {ordered.map((yr) => (
          <li key={yr.index} className={`card flex flex-col gap-3 ${yr.status === "current" ? "ring-2 ring-[var(--accent)]/40" : ""}`}>
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold">{y.yearN(yr.index)}</span>
              <StatusBadge y={yr} />
            </div>
            <p className="text-sm text-muted tabular-nums">
              {fmtDate(yr.start)} – {fmtDate(yr.end)}
            </p>
            <dl className="grid grid-cols-4 gap-2 text-center">
              <MiniStat label={y.entitled} value={yr.entitled} />
              <MiniStat label={y.used} value={yr.used} />
              <MiniStat label={y.remaining} value={yr.remaining} danger={yr.remaining < 0} />
              <MiniStat label={y.expired} value={yr.expired} danger={yr.expired > 0} />
            </dl>
            <p className="text-xs text-muted">
              {y.validUntil}: <span className="font-medium tabular-nums text-[var(--foreground)]">{fmtDate(yr.validUntil)}</span>
              {yr.usableFrom !== yr.start ? <> · {y.usableFrom(fmtDate(yr.usableFrom))}</> : null}
            </p>
            <p className="text-xs text-muted">{breakdownText(yr)}</p>
          </li>
        ))}
      </ul>

      {/* Tablets and desktops: table */}
      <div className="table-wrap hidden md:block" tabIndex={0} role="region" aria-labelledby="years-title">
        <table className="data-table">
          <caption className="sr-only">{y.caption}</caption>
          <thead>
            <tr>
              <th scope="col">{y.year}</th>
              <th scope="col">{y.period}</th>
              <th scope="col" className="num">{y.entitled}</th>
              <th scope="col" className="num">{y.used}</th>
              <th scope="col" className="num">{y.remaining}</th>
              <th scope="col" className="num">{y.expired}</th>
              <th scope="col">{y.validUntil}</th>
            </tr>
          </thead>
          <tbody>
            {ordered.map((yr) => (
              <tr key={yr.index} className={yr.status === "current" ? "row-current" : undefined}>
                <th scope="row" className="whitespace-nowrap">
                  <span className="flex items-center gap-2">
                    {y.yearN(yr.index)}
                    <StatusBadge y={yr} />
                  </span>
                </th>
                <td className="whitespace-nowrap tabular-nums">
                  {fmtDate(yr.start)} – {fmtDate(yr.end)}
                  {yr.usableFrom !== yr.start ? (
                    <div className="text-xs text-muted">{y.usableFrom(fmtDate(yr.usableFrom))}</div>
                  ) : null}
                </td>
                <td className="num">
                  <span className="font-semibold">{fmtNum(yr.entitled)}</span>
                  <div className="max-w-[16rem] text-xs font-normal text-muted">{breakdownText(yr)}</div>
                </td>
                <td className="num">{fmtNum(yr.used)}</td>
                <td className={`num font-semibold ${yr.remaining < 0 ? "text-rose-600 dark:text-rose-400" : "text-emerald-700 dark:text-emerald-400"}`}>
                  {fmtNum(yr.remaining)}
                </td>
                <td className={`num ${yr.expired > 0 ? "font-semibold text-rose-600 dark:text-rose-400" : "text-muted"}`}>
                  {fmtNum(yr.expired)}
                </td>
                <td className="whitespace-nowrap tabular-nums">{fmtDate(yr.validUntil)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function MiniStat({ label, value, danger }: { label: string; value: number; danger?: boolean }) {
  return (
    <div className="rounded-xl bg-[var(--surface-2)] px-1 py-2">
      <dt className="text-[0.65rem] uppercase tracking-wide text-muted">{label}</dt>
      <dd className={`text-lg font-semibold tabular-nums ${danger ? "text-rose-600 dark:text-rose-400" : ""}`}>{fmtNum(value)}</dd>
    </div>
  );
}

export function TotalsTable({ totals }: { totals: TypeTotal[] }) {
  const tt = t.totals;
  const used = totals.filter((x) => x.count > 0);
  return (
    <section aria-labelledby="totals-title" className="flex flex-col gap-3">
      <h2 id="totals-title" className="section-title">
        <span className="section-icon"><IconCalendar /></span>
        {tt.title}
      </h2>

      {used.length === 0 ? (
        <p className="card text-sm text-muted">{tt.noneUsed}</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2" aria-label={tt.caption}>
          {used.map((x) => {
            const info = t.leaveTypes[x.type];
            return (
              <li key={x.type} className="card flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className={`chip chip-${typeTone(x.type)}`}>{info.label}</span>
                  <span className="text-2xl font-bold tabular-nums">
                    {x.workingDays}
                    <span className="ml-1 text-sm font-normal text-muted">{t.common.daysUnit}</span>
                  </span>
                </div>
                <p className="text-xs text-muted">
                  {info.rule} · {t.common.article(info.article)}
                </p>
                {x.byYear.length ? (
                  <p className="flex flex-wrap gap-1.5 text-xs tabular-nums">
                    {x.byYear.map((b) => (
                      <span key={b.year} className="chip">
                        {b.year}: {b.days}
                      </span>
                    ))}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      <details className="card group p-0">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 p-4 text-sm font-medium [&::-webkit-details-marker]:hidden">
          {tt.allRules}
          <span className="text-muted transition-transform group-open:rotate-180">▾</span>
        </summary>
        <ul className="divide-y divide-[var(--line)] border-t border-line">
          {(Object.keys(t.leaveTypes) as LeaveType[]).map((lt) => {
            const info = t.leaveTypes[lt];
            return (
              <li key={lt} className="flex flex-col gap-1 p-4 text-sm sm:flex-row sm:gap-4">
                <span className="font-medium sm:w-48 sm:shrink-0">{info.label}</span>
                <span className="text-muted">
                  {info.rule} · {t.common.article(info.article)}
                </span>
              </li>
            );
          })}
        </ul>
      </details>
    </section>
  );
}

export function WarningsList({
  warnings,
  describe,
}: {
  warnings: Warning[];
  /** Short description of the absence a warning belongs to. */
  describe: (absenceId: string) => string | undefined;
}) {
  const order = { error: 0, warning: 1, info: 2 } as const;
  const sorted = [...warnings].sort((a, b) => order[a.severity] - order[b.severity]);
  return (
    <section aria-labelledby="warnings-title" className="flex flex-col gap-3">
      <h2 id="warnings-title" className="section-title">
        <span className="section-icon"><IconAlert /></span>
        {t.warnings.title}
        {sorted.length ? <span className="chip ml-1">{sorted.length}</span> : null}
      </h2>
      <div aria-live="polite">
        {sorted.length === 0 ? (
          <p className="card text-sm text-muted">{t.warnings.none}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {sorted.map((w, i) => (
              <WarningItem
                key={`${w.code}-${w.absenceId ?? ""}-${i}`}
                w={w}
                context={w.absenceId ? describe(w.absenceId) : undefined}
              />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
