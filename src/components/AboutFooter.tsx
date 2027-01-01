import { useRef, useState } from "react";
import { clearEventLog } from "../analytics/eventLog";
import { clearAllLocalData } from "../stats/persistence";
import { useT } from "../i18n/useLanguage";
import { DialogShell } from "./DialogShell";
import { PrivacyControl } from "./PrivacyControl";
import { downloadResearchExport } from "../analytics/researchCohort";
import { useLang } from "../i18n/useLanguage";

const NOTICES_LABEL = {
  en: "Third-party notices",
  ru: "Сторонние лицензии",
  de: "Lizenzen Dritter",
};

export function AboutFooter() {
  const closeRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [cleared, setCleared] = useState(false);
  const [resetArmed, setResetArmed] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [resetFailed, setResetFailed] = useState(false);
  const t = useT();
  const lang = useLang();

  const handleClear = (): void => {
    clearEventLog();
    setCleared(true);
    setTimeout(() => setCleared(false), 1800);
  };

  const handleReset = async (): Promise<void> => {
    if (resetBusy) return;
    if (!resetArmed) {
      setResetFailed(false);
      setResetArmed(true);
      setTimeout(() => setResetArmed(false), 3000);
      return;
    }
    setResetBusy(true);
    try {
      const clearedAllStores = await clearAllLocalData();
      if (clearedAllStores && typeof window !== "undefined") {
        window.location.reload();
        return;
      }
      setResetFailed(true);
      setResetArmed(false);
    } catch {
      setResetFailed(true);
      setResetArmed(false);
    } finally {
      setResetBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="min-h-8 text-muted underline-offset-2 transition-colors hover:text-text hover:underline"
      >
        {t.about.link}
      </button>
      {open && (
        <DialogShell
          onClose={() => setOpen(false)}
          titleId="about-title"
          initialFocusRef={closeRef}
          panelClassName="max-w-md px-5 pb-6 pt-4 text-left sm:px-7"
          testId="about-dialog"
        >
          <div className="mb-2 flex items-center justify-between">
            <h2 id="about-title" className="fw-display text-2xl font-extrabold">
              {t.about.title}
            </h2>
            <button
              ref={closeRef}
              type="button"
              onClick={() => setOpen(false)}
              className="-mr-3 grid h-11 w-11 place-items-center text-2xl text-muted hover:text-text"
              aria-label={t.about.closeAria}
            >
              ×
            </button>
          </div>
          <p className="text-sm text-text leading-relaxed mb-3">
            {t.about.bylineBy}{" "}
            <a
              href="https://neural-void.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent hover:underline underline-offset-2"
            >
              Neural Void
            </a>
            {t.about.bylineAfter}
          </p>
          <div className="fw-display mt-4 mb-1 text-lg font-bold text-text">
            {t.about.privacy}
          </div>
          <p className="text-sm text-muted leading-relaxed mb-3">{t.about.privacyBody}</p>
          <a
            href={`${import.meta.env.BASE_URL}third-party-notices.txt`}
            target="_blank"
            rel="noopener noreferrer"
            className="mb-3 inline-block text-[13px] text-muted hover:text-text transition-colors underline underline-offset-2"
          >
            {NOTICES_LABEL[lang]}
          </a>
          <div className="fw-display mt-4 mb-1 text-lg font-bold text-text">
            {t.about.support}
          </div>
          <p className="text-sm text-muted leading-relaxed mb-3">
            {t.about.supportBody}{" "}
            <a
              href="mailto:foldwink@neural-void.com"
              className="text-text font-mono text-[13px] hover:text-accent transition-colors"
            >
              foldwink@neural-void.com
            </a>
          </p>
          <div className="flex flex-col items-start gap-3">
            <div>
              <PrivacyControl />
            </div>
            <button
              type="button"
              onClick={handleClear}
              className="text-[13px] text-muted hover:text-text transition-colors underline underline-offset-2 text-left"
            >
              {cleared ? t.about.eventLogCleared : t.about.clearEventLog}
            </button>
            <p className="text-[13px] leading-relaxed text-muted">
              {t.about.researchExportDetail}
            </p>
            <button
              type="button"
              onClick={() => downloadResearchExport(lang)}
              className="text-[13px] text-muted hover:text-text transition-colors underline underline-offset-2 text-left"
              data-testid="research-export"
            >
              {t.about.researchExport}
            </button>
            <button
              type="button"
              onClick={handleReset}
              aria-label={t.about.resetAria}
              disabled={resetBusy}
              className={`text-[13px] underline underline-offset-2 transition-colors text-left ${
                resetArmed ? "text-danger hover:text-danger" : "text-muted hover:text-text"
              }`}
            >
              {resetBusy
                ? t.about.resetBusy
                : resetArmed
                  ? t.about.resetArmed
                  : t.about.resetAll}
            </button>
            {resetFailed && (
              <p className="text-sm text-danger" role="status">
                {t.about.resetFailed}
              </p>
            )}
          </div>
        </DialogShell>
      )}
    </>
  );
}
