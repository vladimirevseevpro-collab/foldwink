import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useGameStore } from "../game/state/appStore";
import { decodePassportFromSeal, type DecodeResult } from "../progression/waxSealTransfer";
import { Button } from "./Button";
import { DialogShell } from "./DialogShell";
import {
  PROFILE_BACKUP_MAX_BYTES,
  ProfileBackupError,
  commitProfileImport,
  hasProfileImportRecovery,
  parseProfileBackup,
  previewProfileBackup,
  readCurrentProfileBackup,
  restoreLastProfileImport,
  type BaselineChoice,
  type BackupPreview,
  type ProfileBackupEnvelope,
  type ProfileImportMode,
} from "../persistence/profileBackup";
import type { PersistedLanguage } from "../persistence/gameRepository";

interface ProfileTransferDialogProps {
  language: PersistedLanguage;
  onClose: () => void;
}

const COPY = {
  en: {
    title: "Move progress",
    intro: "Your folds, solved puzzles and stamps fit into one small file.",
    save: "Save a copy",
    open: "Open a copy",
    paste: "Paste as text",
    check: "Look inside",
    inside: "In this copy",
    solved: "Solved puzzles",
    daily: "Daily puzzles",
    date: "Saved",
    merge: "Add to what is here",
    replace: "Replace what is here",
    baseline: "Which folds should stay?",
    here: "From this device",
    there: "From the copy",
    confirmReplace: "Yes, my progress on this device may be replaced.",
    apply: "Take it over",
    undo: "Undo the last transfer",
    fallback: "The file could not be saved. Copy the text instead:",
    copy: "Copy",
    copied: "Copied.",
    done: "Done. The game restarts now…",
    unreadable: "This does not look like a Foldwink copy.",
    tooBig: "This file is too big to be a Foldwink copy.",
    failed: "That did not work. Please try again.",
    oldPassport: "An old passport",
    oldPassportDetail:
      "It brings back its title, seal, pen and stamps. Folds and stats stay unchanged.",
    close: "Close",
  },
  ru: {
    title: "Перенести прогресс",
    intro: "Сгибы, решённые пазлы и марки помещаются в один маленький файл.",
    save: "Сохранить копию",
    open: "Открыть копию",
    paste: "Вставить текстом",
    check: "Заглянуть внутрь",
    inside: "В этой копии",
    solved: "Решённые пазлы",
    daily: "Пазлы дня",
    date: "Сохранена",
    merge: "Добавить к тому, что есть",
    replace: "Заменить то, что есть",
    baseline: "Какие сгибы оставить?",
    here: "С этого устройства",
    there: "Из копии",
    confirmReplace: "Да, прогресс на этом устройстве можно заменить.",
    apply: "Перенести",
    undo: "Отменить последний перенос",
    fallback: "Файл сохранить не вышло. Скопируй текст:",
    copy: "Копировать",
    copied: "Скопировано.",
    done: "Готово. Игра сейчас перезапустится…",
    unreadable: "Это не похоже на копию Foldwink.",
    tooBig: "Файл слишком большой для копии Foldwink.",
    failed: "Не получилось. Попробуй ещё раз.",
    oldPassport: "Старый паспорт",
    oldPassportDetail:
      "Вернёт титул, печать, перо и марки. Сгибы и статистика останутся без изменений.",
    close: "Закрыть",
  },
  de: {
    title: "Fortschritt übertragen",
    intro: "Falten, gelöste Rätsel und Marken passen in eine kleine Datei.",
    save: "Kopie speichern",
    open: "Kopie öffnen",
    paste: "Als Text einfügen",
    check: "Hineinschauen",
    inside: "In dieser Kopie",
    solved: "Gelöste Rätsel",
    daily: "Tagesrätsel",
    date: "Gespeichert",
    merge: "Zum Vorhandenen hinzufügen",
    replace: "Vorhandenes ersetzen",
    baseline: "Welche Falten sollen bleiben?",
    here: "Von diesem Gerät",
    there: "Aus der Kopie",
    confirmReplace: "Ja, der Fortschritt auf diesem Gerät darf ersetzt werden.",
    apply: "Übernehmen",
    undo: "Letzte Übertragung rückgängig machen",
    fallback: "Die Datei ließ sich nicht speichern. Kopiere den Text:",
    copy: "Kopieren",
    copied: "Kopiert.",
    done: "Fertig. Das Spiel startet gleich neu…",
    unreadable: "Das sieht nicht nach einer Foldwink-Kopie aus.",
    tooBig: "Diese Datei ist zu groß für eine Foldwink-Kopie.",
    failed: "Das hat nicht geklappt. Bitte versuche es noch einmal.",
    oldPassport: "Ein alter Pass",
    oldPassportDetail:
      "Er bringt Titel, Siegel, Feder und Marken zurück. Falten und Statistik bleiben unverändert.",
    close: "Schließen",
  },
};

const OLD_PASSPORT = "FWSEAL1:";

function safeFilename(): string {
  const date = new Date().toISOString().slice(0, 10);
  return `foldwink-profile-backup-${date}.json`;
}

function triggerDownload(content: string): boolean {
  try {
    if (typeof URL === "undefined" || typeof URL.createObjectURL !== "function") return false;
    const url = URL.createObjectURL(new Blob([content], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = safeFilename();
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    return true;
  } catch {
    return false;
  }
}

function bytes(value: string): number {
  return new TextEncoder().encode(value).byteLength;
}

export function ProfileTransferDialog({ language, onClose }: ProfileTransferDialogProps) {
  const copy = COPY[language];
  const importLegacyPassport = useGameStore((state) => state.importLegacyPassport);
  const saveRef = useRef<HTMLButtonElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [oldPassport, setOldPassport] = useState<DecodeResult | null>(null);
  const [exportText, setExportText] = useState("");
  const [showExportFallback, setShowExportFallback] = useState(false);
  const [rawImport, setRawImport] = useState("");
  const [envelope, setEnvelope] = useState<ProfileBackupEnvelope | null>(null);
  const [preview, setPreview] = useState<BackupPreview | null>(null);
  const [mode, setMode] = useState<ProfileImportMode>("merge");
  const [baselineChoice, setBaselineChoice] = useState<BaselineChoice | null>(null);
  const [replaceConfirmed, setReplaceConfirmed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const [hasRecovery, setHasRecovery] = useState(false);

  useEffect(() => {
    void hasProfileImportRecovery().then(setHasRecovery);
  }, []);

  const describe = (caught: unknown) =>
    caught instanceof ProfileBackupError ? copy.unreadable : copy.failed;

  const resetPreview = () => {
    setEnvelope(null);
    setOldPassport(null);
    setPreview(null);
    setBaselineChoice(null);
    setReplaceConfirmed(false);
    setNotice(null);
  };

  const setImportText = (value: string) => {
    setRawImport(value);
    resetPreview();
    setError(null);
  };

  const handleExport = async () => {
    setWorking(true);
    setError(null);
    setNotice(null);
    try {
      const backup = await readCurrentProfileBackup(language);
      setExportText(backup);
      setShowExportFallback(!triggerDownload(backup));
    } catch (caught) {
      setError(describe(caught));
    } finally {
      setWorking(false);
    }
  };

  const handleCopyExport = async () => {
    try {
      await navigator.clipboard.writeText(exportText);
      setNotice(copy.copied);
    } catch (caught) {
      setError(describe(caught));
    }
  };

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > PROFILE_BACKUP_MAX_BYTES) {
      setError(copy.tooBig);
      return;
    }
    try {
      const text = await file.text();
      setImportText(text);
      await handlePreview(text);
    } catch (caught) {
      setError(describe(caught));
    }
  };

  const handlePreview = async (raw = rawImport) => {
    setError(null);
    setNotice(null);
    // Codes from the first passports still open in the same place.
    if (raw.trim().startsWith(OLD_PASSPORT)) {
      const decoded = decodePassportFromSeal(raw);
      if (decoded.ok && decoded.profile) setOldPassport(decoded);
      else setError(copy.unreadable);
      return;
    }
    if (bytes(raw) > PROFILE_BACKUP_MAX_BYTES) {
      setError(copy.tooBig);
      return;
    }
    try {
      const parsed = parseProfileBackup(raw);
      // Preview is deliberately read-only; commit only happens below.
      setWorking(true);
      const current = parseProfileBackup(await readCurrentProfileBackup(language));
      setEnvelope(parsed);
      setPreview(previewProfileBackup(current.aggregate, parsed));
    } catch (caught) {
      setError(describe(caught));
    } finally {
      setWorking(false);
    }
  };

  const handleCommit = async () => {
    if (!envelope || !preview) return;
    if (mode === "replace" && !replaceConfirmed) return;
    if (mode === "merge" && preview.requiresBaselineSelection && !baselineChoice) return;
    setWorking(true);
    setError(null);
    try {
      await commitProfileImport(envelope, mode, baselineChoice ?? undefined);
      setNotice(copy.done);
      window.setTimeout(() => window.location.reload(), 350);
    } catch (caught) {
      setError(describe(caught));
    } finally {
      setWorking(false);
    }
  };

  const handleOldPassport = async () => {
    const incoming = oldPassport?.profile;
    if (!incoming) return;
    setWorking(true);
    setError(null);
    const saved = await importLegacyPassport({
      playerSeed: oldPassport.playerSeed,
      sealId: incoming.sealId,
      nibId: incoming.nibId,
      titleId: incoming.titleId,
      collectedStampIds: incoming.collectedStampIds,
    });
    setWorking(false);
    if (saved) onClose();
    else setError(copy.failed);
  };

  const handleRestore = async () => {
    setWorking(true);
    setError(null);
    try {
      await restoreLastProfileImport(language);
      setNotice(copy.done);
      window.setTimeout(() => window.location.reload(), 350);
    } catch (caught) {
      setError(describe(caught));
    } finally {
      setWorking(false);
    }
  };

  const canCommit =
    !!envelope &&
    !!preview &&
    !working &&
    (mode !== "replace" || replaceConfirmed) &&
    (mode !== "merge" || !preview.requiresBaselineSelection || !!baselineChoice);

  const formatDate = (value: string | number) =>
    new Date(value).toLocaleDateString(language, {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

  return (
    <DialogShell
      onClose={onClose}
      titleId="profile-transfer-title"
      descriptionId="profile-transfer-description"
      initialFocusRef={saveRef}
      panelClassName="max-w-md p-5 sm:p-7"
      testId="profile-transfer-dialog"
    >
      <div className="space-y-4 text-left">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="profile-transfer-title" className="fw-display text-2xl font-bold">
              {copy.title}
            </h2>
            <p id="profile-transfer-description" className="mt-1 text-sm text-muted">
              {copy.intro}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="-mr-2 -mt-2 min-h-11 min-w-11 shrink-0 text-2xl leading-none text-muted hover:text-text"
            aria-label={copy.close}
          >
            ×
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Button
            ref={saveRef}
            onClick={handleExport}
            disabled={working}
            data-testid="profile-transfer-export"
          >
            {copy.save}
          </Button>
          <Button
            variant="secondary"
            onClick={() => fileRef.current?.click()}
            disabled={working}
            data-testid="profile-transfer-open"
          >
            {copy.open}
          </Button>
          <input
            ref={fileRef}
            id="profile-import-file"
            type="file"
            accept="application/json,.json"
            onChange={handleFile}
            className="hidden"
            tabIndex={-1}
            aria-label={copy.open}
          />
        </div>

        {showExportFallback && exportText && (
          <div className="space-y-2">
            <label className="block text-sm" htmlFor="profile-export-text">
              {copy.fallback}
            </label>
            <textarea
              id="profile-export-text"
              readOnly
              value={exportText}
              rows={4}
              className="w-full rounded border border-line bg-white/50 p-2 font-mono text-xs"
            />
            <Button variant="secondary" onClick={handleCopyExport}>
              {copy.copy}
            </Button>
          </div>
        )}

        <details>
          <summary
            className="flex min-h-11 cursor-pointer items-center text-sm text-muted underline underline-offset-4 hover:text-text"
            data-testid="profile-transfer-paste"
          >
            {copy.paste}
          </summary>
          <textarea
            id="profile-import-text"
            aria-label={copy.paste}
            value={rawImport}
            onChange={(event) => setImportText(event.target.value)}
            rows={4}
            className="w-full rounded border border-line bg-white/50 p-2 font-mono text-xs focus:border-accentBorder focus:outline-none"
            data-testid="profile-transfer-import-text"
          />
          <Button
            variant="secondary"
            onClick={() => void handlePreview()}
            disabled={!rawImport.trim() || working}
            className="mt-2 w-full"
            data-testid="profile-transfer-preview-action"
          >
            {copy.check}
          </Button>
        </details>

        {oldPassport?.profile && (
          <section
            className="space-y-3 border-t border-line pt-4"
            data-testid="passport-diff-preview"
          >
            <h3 className="fw-display text-xl font-bold">{copy.oldPassport}</h3>
            <p className="text-sm text-muted">{copy.oldPassportDetail}</p>
            <Button
              className="w-full"
              onClick={() => void handleOldPassport()}
              disabled={working}
              data-testid="legacy-passport-apply"
            >
              {copy.apply}
            </Button>
          </section>
        )}

        {preview && envelope && (
          <section
            className="fw-ledger space-y-4 border-t border-line pt-4"
            data-testid="profile-transfer-preview"
          >
            <div>
              <h3 className="fw-display text-xl font-bold">{copy.inside}</h3>
              <dl className="mt-1">
                {[
                  [copy.solved, preview.solvedMarkers],
                  [copy.daily, preview.dailyRecords],
                  [copy.date, formatDate(preview.createdAt)],
                ].map(([label, value]) => (
                  <div key={label} className="fw-ledger-row">
                    <dt>{label}</dt>
                    <dd className="fw-hand">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="grid gap-1" role="radiogroup" aria-label={copy.title}>
              {(["merge", "replace"] as const).map((value) => (
                <label key={value} className="flex min-h-11 items-center gap-3">
                  <input
                    type="radio"
                    name="profile-import-mode"
                    className="h-5 w-5 accent-[var(--theme-accent-depth)]"
                    checked={mode === value}
                    onChange={() => {
                      setMode(value);
                      setReplaceConfirmed(false);
                    }}
                  />
                  {copy[value]}
                </label>
              ))}
            </div>

            {mode === "merge" && preview.requiresBaselineSelection && (
              <fieldset className="grid gap-1 border-t border-line pt-3">
                <legend className="font-bold">{copy.baseline}</legend>
                {(
                  [
                    ["current", copy.here, preview.currentLegacyBaseline],
                    ["imported", copy.there, preview.importedLegacyBaseline],
                  ] as const
                ).map(([value, label, folds]) => (
                  <label key={value} className="flex min-h-11 items-center gap-3">
                    <input
                      type="radio"
                      name="profile-baseline"
                      className="h-5 w-5 accent-[var(--theme-accent-depth)]"
                      checked={baselineChoice === value}
                      onChange={() => setBaselineChoice(value)}
                    />
                    {label}: {folds}
                  </label>
                ))}
              </fieldset>
            )}

            {mode === "replace" && (
              <label className="flex min-h-11 items-center gap-3 font-semibold text-danger">
                <input
                  type="checkbox"
                  className="h-5 w-5 shrink-0 accent-[var(--theme-accent-depth)]"
                  checked={replaceConfirmed}
                  onChange={(event) => setReplaceConfirmed(event.target.checked)}
                />
                {copy.confirmReplace}
              </label>
            )}

            <Button
              className="w-full"
              onClick={handleCommit}
              disabled={!canCommit}
              data-testid="profile-transfer-commit"
            >
              {copy.apply}
            </Button>
          </section>
        )}

        {hasRecovery && (
          <button
            type="button"
            onClick={handleRestore}
            disabled={working}
            className="min-h-11 text-sm text-muted underline underline-offset-4 hover:text-text"
            data-testid="profile-transfer-restore"
          >
            {copy.undo}
          </button>
        )}

        {(error || notice) && (
          <p
            role="status"
            aria-live="polite"
            className={`text-sm font-semibold ${error ? "text-danger" : "text-accent"}`}
          >
            {error ?? notice}
          </p>
        )}
      </div>
    </DialogShell>
  );
}
