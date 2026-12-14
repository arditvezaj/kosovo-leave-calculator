"use client";

import { useRef, useState } from "react";
import { t } from "@/lib/i18n";
import { leaveStore } from "@/lib/storage/leaveStore";

type Status = { kind: "ok" | "error"; text: string } | null;

/** Export the saved data to a JSON file, or replace it from one. */
export function BackupPanel() {
  const b = t.backup;
  const fileRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<Status>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    const file = input.files?.[0];
    input.value = ""; // allow choosing the same file again
    if (!file) return;
    let text: string;
    try {
      text = await file.text();
    } catch {
      setStatus({ kind: "error", text: b.errors.read });
      return;
    }
    const res = leaveStore.readBackup(text);
    if (!res.ok) {
      setStatus({ kind: "error", text: b.errors[res.reason] });
      return;
    }
    if (!window.confirm(b.importConfirm(res.state.absences.length))) {
      setStatus({ kind: "ok", text: b.cancelled });
      return;
    }
    leaveStore.replaceAll(res.state);
    setStatus({
      kind: "ok",
      text: b.imported(res.state.absences.length) + (res.skipped ? b.skipped(res.skipped) : ""),
    });
  }

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="label mb-1">{b.title}</legend>
      <p className="hint">{b.help}</p>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          className="btn"
          aria-label={b.exportLabel}
          onClick={() => {
            leaveStore.exportBackup();
            setStatus({ kind: "ok", text: b.exported });
          }}
        >
          <DownloadIcon />
          {b.export}
        </button>
        <button type="button" className="btn" aria-label={b.importLabel} onClick={() => fileRef.current?.click()}>
          <UploadIcon />
          {b.import}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          data-testid="backup-file"
          onChange={onFile}
        />
      </div>
      <p
        role="status"
        className={`min-h-[1.25rem] text-xs font-medium ${status?.kind === "error" ? "text-rose-600 dark:text-rose-400" : "text-emerald-700 dark:text-emerald-400"}`}
      >
        {status?.text ?? ""}
      </p>
    </fieldset>
  );
}

function DownloadIcon() {
  return (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
    </svg>
  );
}

function UploadIcon() {
  return (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20V9M7 14l5-5 5 5M5 4h14" />
    </svg>
  );
}
