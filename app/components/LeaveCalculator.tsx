"use client";

import { useMemo, useState } from "react";
import { fmtDate, t } from "@/lib/i18n";
import { calculate } from "@/lib/leave/calculate";
import type { Absence } from "@/lib/leave/types";
import { useLeaveState, useToday } from "@/lib/storage/leaveStore";
import { AbsenceForm } from "./AbsenceForm";
import { AbsenceList } from "./AbsenceList";
import { CalendarView } from "./CalendarView";
import { IconPlus } from "./icons";
import { Modal } from "./Modal";
import { SummaryCards, TotalsTable, WarningsList, YearTable } from "./Results";
import { SettingsPanel } from "./SettingsPanel";

/** What the modal shows: editing an absence, or adding one (phones). */
type ModalState = { kind: "edit"; absence: Absence } | { kind: "add" } | null;

export function LeaveCalculator() {
  const state = useLeaveState();
  const today = useToday();
  const [modal, setModal] = useState<ModalState>(null);
  const [formKey, setFormKey] = useState(0);

  const result = useMemo(
    () => (state && today && state.settings.startDate ? calculate({ ...state, today }) : null),
    [state, today],
  );

  if (!state || !today) {
    return (
      <div className="flex flex-col gap-4" role="status" aria-label={t.app.loading}>
        <div className="skeleton h-20" />
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-24" />
          ))}
        </div>
        <div className="skeleton h-64" />
      </div>
    );
  }

  const describe = (id: string) => {
    const a = state.absences.find((x) => x.id === id);
    return a ? `${t.leaveTypes[a.type].label} ${fmtDate(a.start)} – ${fmtDate(a.end)}` : undefined;
  };

  const closeModal = () => setModal(null);
  const workWeek = state.settings.workWeek;

  return (
    <>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(320px,400px)_1fr] lg:items-start lg:gap-8">
        {/* Sidebar: settings and (on large screens) the add form */}
        <aside className="flex flex-col gap-6 lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto lg:pb-2 scroll-thin">
          <SettingsPanel settings={state.settings} />
          <div className="hidden lg:block">
            <AbsenceForm key={`inline-${formKey}`} editing={null} workWeek={workWeek} onDone={() => setFormKey((k) => k + 1)} />
          </div>
        </aside>

        <div className="flex min-w-0 flex-col gap-8">
          {result ? (
            <>
              <SummaryCards result={result} />
              <WarningsList warnings={result.warnings} describe={describe} />
              <AbsenceList
                absences={result.absences}
                editingId={modal?.kind === "edit" ? modal.absence.id : null}
                onEdit={(a) => setModal({ kind: "edit", absence: a })}
              />
              <YearTable years={result.years} />
              <TotalsTable totals={result.totals} />
            </>
          ) : (
            <div className="card empty-state">
              <p className="text-muted">{t.app.needStartDate}</p>
            </div>
          )}
          <CalendarView today={today} absences={state.absences} workWeek={workWeek} />
        </div>
      </div>

      {/* Phones and tablets: floating button opens the add form in a modal */}
      <button type="button" className="fab lg:hidden" onClick={() => setModal({ kind: "add" })}>
        <IconPlus className="size-5" />
        {t.absences.addFab}
      </button>

      {modal ? (
        <Modal title={modal.kind === "edit" ? t.absences.formTitleEdit : t.absences.formTitleAdd} onClose={closeModal}>
          <AbsenceForm
            key={modal.kind === "edit" ? `edit-${modal.absence.id}` : "add"}
            variant="plain"
            editing={modal.kind === "edit" ? modal.absence : null}
            workWeek={workWeek}
            onDone={closeModal}
          />
        </Modal>
      ) : null}
    </>
  );
}
