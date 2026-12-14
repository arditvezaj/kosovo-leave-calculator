"use client";

import { fmtDate, fmtNum, t } from "@/lib/i18n";
import { maternityPhases } from "@/lib/leave/calculate";
import type { Absence, AbsenceResult } from "@/lib/leave/types";
import { leaveStore } from "@/lib/storage/leaveStore";
import { IconCalendar, IconEdit, IconTrash } from "./icons";
import { typeTone, WarningItem } from "./Results";

interface Props {
  absences: AbsenceResult[];
  editingId: string | null;
  onEdit: (a: Absence) => void;
}

export function AbsenceList({ absences, editingId, onEdit }: Props) {
  const a = t.absences;
  // Newest first.
  const ordered = [...absences].reverse();
  return (
    <section aria-labelledby="absences-title" className="flex flex-col gap-3">
      <h2 id="absences-title" className="section-title">
        <span className="section-icon"><IconCalendar /></span>
        {a.title}
        {absences.length ? <span className="chip ml-1">{a.count(absences.length)}</span> : null}
      </h2>
      {absences.length === 0 ? (
        <p className="card text-sm text-muted">{a.empty}</p>
      ) : (
        <ul className="flex flex-col gap-3" aria-label={a.caption}>
          {ordered.map((r) => (
            <AbsenceCard key={r.absence.id} r={r} editing={editingId === r.absence.id} onEdit={onEdit} />
          ))}
        </ul>
      )}
    </section>
  );
}

function AbsenceCard({ r, editing, onEdit }: { r: AbsenceResult; editing: boolean; onEdit: (a: Absence) => void }) {
  const a = t.absences;
  const ab = r.absence;
  const tone = typeTone(ab.type);
  const label = t.leaveTypes[ab.type].label;
  const what = `${label}, ${fmtDate(ab.start)} – ${fmtDate(ab.end)}`;

  return (
    <li className={`card absence-card tone-${tone} ${editing ? "ring-2 ring-[var(--accent)]/50" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1.5">
          <span className={`chip chip-${tone} self-start`}>{label}</span>
          <p className="font-semibold tabular-nums">
            {fmtDate(ab.start)} <span className="text-muted">–</span> {fmtDate(ab.end)}
          </p>
          {ab.note ? <p className="text-sm text-muted break-words">{ab.note}</p> : null}
        </div>
        <div className="flex shrink-0 gap-1">
          <button type="button" className="icon-btn" aria-label={a.editLabel(what)} title={t.common.edit} onClick={() => onEdit(ab)}>
            <IconEdit />
          </button>
          <button
            type="button"
            className="icon-btn icon-btn-danger"
            aria-label={a.deleteLabel(what)}
            title={t.common.delete}
            onClick={() => {
              if (window.confirm(a.deleteConfirm)) leaveStore.removeAbsence(ab.id);
            }}
          >
            <IconTrash />
          </button>
        </div>
      </div>

      <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <div>
          <dt className="text-xs text-muted">{a.calendarDays}</dt>
          <dd className="font-semibold tabular-nums">{r.calendarDays}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">{a.workingDays}</dt>
          <dd className="font-semibold tabular-nums">{r.workingDays}</dd>
        </div>
        {ab.type === "annual" ? (
          <div>
            <dt className="text-xs text-muted">{a.counted}</dt>
            <dd className="font-semibold tabular-nums">{t.common.days(fmtNum(r.countedDays))}</dd>
          </div>
        ) : null}
      </dl>

      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
        {ab.type === "annual" ? (
          <>
            {r.charges.map((c) => (
              <span key={`${c.yearIndex}-${c.overdraft}`} className={`chip ${c.overdraft ? "chip-danger" : "chip-annual"}`}>
                {c.overdraft ? a.overdraftCharge(c.yearIndex, fmtNum(c.days)) : a.charge(c.yearIndex, fmtNum(c.days))}
              </span>
            ))}
            {r.holidaysExcluded > 0 ? <span className="chip">{a.holidaysExcluded(r.holidaysExcluded)}</span> : null}
            {r.sickDaysExcluded > 0 ? <span className="chip chip-sick">{a.sickExcluded(r.sickDaysExcluded)}</span> : null}
          </>
        ) : (
          <>
            <span className="chip">{a.notAnnual}</span>
            {r.holidaysExcluded > 0 ? <span className="chip">{a.holidaysExcluded(r.holidaysExcluded)}</span> : null}
          </>
        )}
      </div>

      {ab.type === "maternity" ? (
        <ol className="mt-3 flex flex-col gap-1 border-l-2 border-[var(--other)] pl-3 text-xs">
          {maternityPhases(ab.start).map((p) => (
            <li key={p.phase}>
              <span className="tabular-nums">{fmtDate(p.start)} – {fmtDate(p.end)}</span>
              <span className="text-muted"> · {t.maternityPhases[p.phase]}</span>
            </li>
          ))}
        </ol>
      ) : null}

      {r.warnings.length ? (
        <ul className="mt-3 flex flex-col gap-1.5">
          {r.warnings.map((w, i) => (
            <WarningItem key={`${w.code}-${i}`} w={w} />
          ))}
        </ul>
      ) : null}
    </li>
  );
}
