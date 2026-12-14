"use client";

import { useId, useState } from "react";
import { t } from "@/lib/i18n";
import { countWorkingDays } from "@/lib/leave/calculate";
import type { ISODate } from "@/lib/leave/dates";
import { LEAVE_TYPES, type Absence, type LeaveType, type WorkWeek } from "@/lib/leave/types";
import { leaveStore } from "@/lib/storage/leaveStore";
import { DateField } from "./DateField";
import { IconPlus } from "./icons";

interface Props {
  /** The absence being edited, or null to add a new one. Parent sets `key` to reset the form. */
  editing: Absence | null;
  workWeek: WorkWeek;
  onDone: () => void;
  /** "card": standalone card with its own heading. "plain": inside a modal that has the heading. */
  variant?: "card" | "plain";
}

function newId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function AbsenceForm({ editing, workWeek, onDone, variant = "card" }: Props) {
  const a = t.absences;
  const uid = useId();
  const ids = {
    title: `${uid}-title`,
    type: `${uid}-type`,
    rule: `${uid}-rule`,
    start: `${uid}-start`,
    end: `${uid}-end`,
    note: `${uid}-note`,
  };
  const [type, setType] = useState<LeaveType>(editing?.type ?? "annual");
  const [start, setStart] = useState<ISODate | null>(editing?.start ?? null);
  const [end, setEnd] = useState<ISODate | null>(editing?.end ?? null);
  const [note, setNote] = useState(editing?.note ?? "");
  const [submitted, setSubmitted] = useState(false);

  const rangeError = start && end && end < start ? a.endBeforeStart : null;
  const preview = start && end && !rangeError ? countWorkingDays(start, end, workWeek) : null;
  const typeInfo = t.leaveTypes[type];
  const title = editing ? a.formTitleEdit : a.formTitleAdd;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    if (!start || !end || rangeError) return;
    leaveStore.upsertAbsence({
      id: editing?.id ?? newId(),
      type,
      start,
      end,
      note: note.trim() || undefined,
    });
    onDone();
  }

  return (
    <form
      onSubmit={submit}
      aria-labelledby={variant === "card" ? ids.title : undefined}
      aria-label={variant === "plain" ? title : undefined}
      className={variant === "card" ? "card flex flex-col gap-4" : "flex flex-col gap-4"}
      noValidate
    >
      {variant === "card" ? (
        <h2 id={ids.title} className="section-title">
          <span className="section-icon"><IconPlus /></span>
          {title}
        </h2>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <label htmlFor={ids.type} className="label">
          {a.type}
        </label>
        <select
          id={ids.type}
          data-autofocus
          className="field"
          value={type}
          aria-describedby={ids.rule}
          onChange={(e) => setType(e.target.value as LeaveType)}
        >
          {LEAVE_TYPES.map((lt) => (
            <option key={lt} value={lt}>
              {t.leaveTypes[lt].label}
            </option>
          ))}
        </select>
        <p id={ids.rule} className="hint">
          {typeInfo.rule} · {t.common.article(typeInfo.article)}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <DateField
          id={ids.start}
          label={a.start}
          value={start}
          required
          error={submitted && !start ? t.common.required : null}
          onChange={setStart}
        />
        <DateField
          id={ids.end}
          label={a.end}
          value={end}
          required
          error={rangeError ?? (submitted && !end ? t.common.required : null)}
          onChange={setEnd}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={ids.note} className="label">
          {a.note}
        </label>
        <input
          id={ids.note}
          type="text"
          className="field"
          maxLength={500}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>

      <p className="preview" aria-live="polite">
        {preview !== null ? a.preview(preview) : a.previewEmpty}
      </p>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {editing || variant === "plain" ? (
          <button type="button" className="btn" onClick={onDone}>
            {t.common.cancel}
          </button>
        ) : null}
        <button type="submit" className="btn btn-primary">
          {editing ? a.saveButton : a.addButton}
        </button>
      </div>
    </form>
  );
}
