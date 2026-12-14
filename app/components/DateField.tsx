"use client";

import { useId, useState } from "react";
import { fmtDate, parseDMY, t } from "@/lib/i18n";
import type { ISODate } from "@/lib/leave/dates";

interface Props {
  label: string;
  value: ISODate | null;
  onChange: (iso: ISODate | null) => void;
  required?: boolean;
  error?: string | null;
  id?: string;
}

/** Text field for dates in DD.MM.YYYY. Follows `value` when it changes from outside. */
export function DateField({ label, value, onChange, required, error, id }: Props) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const hintId = `${inputId}-hint`;
  const errId = `${inputId}-err`;
  const [text, setText] = useState(value ? fmtDate(value) : "");
  const [touched, setTouched] = useState(false);
  const [prevValue, setPrevValue] = useState(value);

  // The value changed from outside (e.g. a reset): show it.
  if (value !== prevValue) {
    setPrevValue(value);
    const current = text.trim() === "" ? null : parseDMY(text);
    if (current !== value) {
      setText(value ? fmtDate(value) : "");
      setTouched(false);
    }
  }

  const parsed = text.trim() === "" ? null : parseDMY(text);
  const formatError =
    touched && text.trim() !== "" && !parsed
      ? t.common.invalidDate
      : touched && required && text.trim() === ""
        ? t.common.required
        : null;
  const shownError = formatError ?? error ?? null;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="label">
        {label}
        {required ? <span aria-hidden="true" className="text-rose-600"> *</span> : null}
      </label>
      <input
        id={inputId}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        placeholder="DD.MM.YYYY"
        value={text}
        required={required}
        aria-required={required}
        aria-invalid={shownError ? true : undefined}
        aria-describedby={`${hintId}${shownError ? ` ${errId}` : ""}`}
        onChange={(e) => {
          const v = e.target.value;
          setText(v);
          const p = v.trim() === "" ? null : parseDMY(v);
          if (p || v.trim() === "") onChange(p);
        }}
        onBlur={() => {
          setTouched(true);
          if (parsed) setText(fmtDate(parsed));
        }}
        className="field"
      />
      <span id={hintId} className="hint">
        {t.common.dateHint}
      </span>
      {shownError ? (
        <span id={errId} role="alert" className="text-xs font-medium text-rose-700 dark:text-rose-400">
          {shownError}
        </span>
      ) : null}
    </div>
  );
}
