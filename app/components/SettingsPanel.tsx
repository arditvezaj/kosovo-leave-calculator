"use client";

import { useState } from "react";
import { fmtDate, t } from "@/lib/i18n";
import type { Settings } from "@/lib/leave/types";
import { leaveStore } from "@/lib/storage/leaveStore";
import { BackupPanel } from "./BackupPanel";
import { DateField } from "./DateField";
import { IconChevronDown, IconSettings } from "./icons";

export function SettingsPanel({ settings }: { settings: Settings }) {
  const set = leaveStore.setSettings;
  const s = t.settings;
  // Open at first visit (no start date yet); afterwards the user decides.
  const [open, setOpen] = useState(settings.startDate === null);

  const summary = settings.startDate
    ? s.summaryLine(
        fmtDate(settings.startDate),
        settings.yearMode === "calendar" ? s.modeShortCalendar : s.modeShortStart,
        settings.workWeek,
      )
    : s.summaryNoStart;

  return (
    <details
      className="card group p-0"
      open={open}
      onToggle={(e) => setOpen((e.currentTarget as HTMLDetailsElement).open)}
    >
      <summary className="flex cursor-pointer list-none items-center gap-3 rounded-2xl p-4 sm:p-5 [&::-webkit-details-marker]:hidden">
        <span className="section-icon">
          <IconSettings />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="font-semibold">{s.title}</span>
          <span className="truncate text-sm text-muted">{summary}</span>
        </span>
        <IconChevronDown className="size-5 shrink-0 text-muted transition-transform group-open:rotate-180" />
      </summary>

      <div className="flex flex-col gap-5 border-t border-line p-4 sm:p-5">
        <DateField
          label={s.startDate}
          value={settings.startDate}
          required
          onChange={(iso) => set({ startDate: iso })}
        />

        <fieldset className="flex flex-col gap-2">
          <legend className="label mb-1">{s.priorExperience}</legend>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5 text-sm text-muted">
              {s.priorYears}
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={60}
                step={1}
                className="field"
                value={settings.priorExperienceYears}
                onChange={(e) => set({ priorExperienceYears: Math.max(0, Math.floor(Number(e.target.value) || 0)) })}
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm text-muted">
              {s.priorMonths}
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={11}
                step={1}
                className="field"
                value={settings.priorExperienceMonths}
                onChange={(e) =>
                  set({ priorExperienceMonths: Math.min(11, Math.max(0, Math.floor(Number(e.target.value) || 0))) })
                }
              />
            </label>
          </div>
          <p className="hint">{s.priorHelp}</p>
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="label mb-1">{s.extrasLegend}</legend>
          <Toggle label={s.motherChildUnder3} checked={settings.motherChildUnder3} onChange={(v) => set({ motherChildUnder3: v })} />
          <Toggle label={s.singleParent} checked={settings.singleParent} onChange={(v) => set({ singleParent: v })} />
          <Toggle label={s.disability} checked={settings.disability} onChange={(v) => set({ disability: v })} />
          <p className="hint">{s.extrasHelp}</p>
          <Toggle label={s.harmful} checked={settings.harmfulConditions} onChange={(v) => set({ harmfulConditions: v })} />
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="label mb-1">{s.workWeekLegend}</legend>
          <div className="segmented">
            <Segment name="workWeek" label={s.workWeek5} checked={settings.workWeek === 5} onChange={() => set({ workWeek: 5 })} />
            <Segment name="workWeek" label={s.workWeek6} checked={settings.workWeek === 6} onChange={() => set({ workWeek: 6 })} />
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="label mb-1">{s.yearModeLegend}</legend>
          <div className="segmented">
            <Segment name="yearMode" label={s.yearModeStart} checked={settings.yearMode === "startDate"} onChange={() => set({ yearMode: "startDate" })} />
            <Segment name="yearMode" label={s.yearModeCalendar} checked={settings.yearMode === "calendar"} onChange={() => set({ yearMode: "calendar" })} />
          </div>
          <p className="hint">{s.yearModeHelp}</p>
          {settings.yearMode === "startDate" ? (
            <label className="mt-1 flex flex-col gap-1.5 text-sm">
              <span className="label">{s.carryover}</span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={60}
                step={1}
                className="field w-28"
                value={settings.carryoverMonths}
                aria-describedby="carryover-help"
                onChange={(e) => set({ carryoverMonths: Math.max(0, Math.floor(Number(e.target.value) || 0)) })}
              />
              <span id="carryover-help" className="hint">
                {s.carryoverHelp}
              </span>
            </label>
          ) : null}
        </fieldset>

        <BackupPanel />

        <button
          type="button"
          className="btn btn-danger self-start"
          onClick={() => {
            if (window.confirm(s.resetConfirm)) leaveStore.reset();
          }}
        >
          {s.reset}
        </button>
      </div>
    </details>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="toggle-row">
      <span className="text-sm">{label}</span>
      <input type="checkbox" role="switch" className="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

function Segment({ name, label, checked, onChange }: { name: string; label: string; checked: boolean; onChange: () => void }) {
  return (
    <label className="segment">
      <input type="radio" name={name} className="sr-only" checked={checked} onChange={onChange} />
      <span>{label}</span>
    </label>
  );
}
