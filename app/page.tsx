import { t } from "@/lib/i18n";
import { LeaveCalculator } from "./components/LeaveCalculator";
import { IconCalendar, IconInfo } from "./components/icons";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="hero">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 pb-16 pt-8 sm:px-6 sm:pt-10 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="hero-logo">
              <IconCalendar className="size-6" />
            </span>
            <span className="hero-badge">{t.app.lawBadge}</span>
          </div>
          <div className="flex flex-col gap-2">
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{t.app.title}</h1>
            <p className="max-w-2xl text-base opacity-85 sm:text-lg">{t.app.subtitle}</p>
          </div>
          <p role="note" className="hero-note">
            <IconInfo className="mt-0.5 size-4 shrink-0" />
            <span>{t.app.disclaimer}</span>
          </p>
        </div>
      </header>

      <main className="mx-auto -mt-10 w-full max-w-7xl flex-1 px-4 pb-28 sm:px-6 lg:px-8 lg:pb-12">
        <LeaveCalculator />
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-1 px-4 py-6 text-xs text-muted sm:px-6 lg:px-8">
          <p>{t.app.disclaimer}</p>
          <p>{t.app.storageNote}</p>
          <p>
            <a
              className="underline underline-offset-2 hover:text-[var(--accent)]"
              href="https://gzk.rks-gov.net/ActDocumentDetail.aspx?ActID=2735"
              target="_blank"
              rel="noopener noreferrer"
            >
              {t.app.sourcesLink}
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
