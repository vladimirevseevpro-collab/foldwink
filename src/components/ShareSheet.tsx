import { useEffect, useMemo, useRef, useState } from "react";
import { DialogShell } from "./DialogShell";
import { Button } from "./Button";
import { renderShareCard, type ShareCardOptions } from "../share/shareCard";
import type { Lang } from "../i18n/strings";
import { FoldwinkIcon, type FoldwinkIconName } from "./FoldwinkIcon";
import { trackEvent } from "../analytics/eventLog";
import { usePostcardFilm } from "./usePostcardFilm";
import "../styles/share.css";

type ShareAction = "film" | "text" | "challenge" | "square" | "story";
type ShareOutcome = "shared" | "unsupported" | "failed" | "cancelled";
type Fallback =
  | { kind: "text"; text: string; label: string }
  | { kind: "image"; blob: Blob; filename: string; label: string };

interface Copy {
  title: string;
  close: string;
  text: string;
  challenge: string;
  square: string;
  film: string;
  filmSaved: string;
  story: string;
  copied: string;
  downloaded: string;
  failed: string;
  copy: string;
  copyImage: string;
  download: string;
  preview: string;
}

const COPY: Record<Lang, Copy> = {
  en: {
    title: "Share",
    close: "Close share options",
    text: "Text",
    challenge: "Challenge",
    square: "Picture",
    film: "Film",
    filmSaved: "Film saved.",
    story: "Story",
    copied: "Copied.",
    downloaded: "Image downloaded.",
    failed: "Direct sharing is not available here. Take it with you instead:",
    copy: "Copy",
    copyImage: "Copy image",
    download: "Download image",
    preview: "Share image preview",
  },
  ru: {
    title: "Поделиться",
    close: "Закрыть варианты публикации",
    text: "Текст",
    challenge: "Вызов другу",
    square: "Картинка",
    film: "Ролик",
    filmSaved: "Ролик сохранён.",
    story: "Сторис",
    copied: "Скопировано.",
    downloaded: "Картинка скачана.",
    failed: "Здесь поделиться напрямую нельзя. Можно забрать вот так:",
    copy: "Копировать",
    copyImage: "Копировать",
    download: "Скачать",
    preview: "Предпросмотр изображения",
  },
  de: {
    title: "Teilen",
    close: "Teilen-Optionen schließen",
    text: "Text",
    challenge: "Herausfordern",
    square: "Bild",
    film: "Film",
    filmSaved: "Film gespeichert.",
    story: "Story",
    copied: "Kopiert.",
    downloaded: "Bild heruntergeladen.",
    failed: "Direktes Teilen geht hier nicht. So kannst du es mitnehmen:",
    copy: "Kopieren",
    copyImage: "Bild kopieren",
    download: "Bild herunterladen",
    preview: "Vorschau des Share-Bildes",
  },
};

function isUserCancellation(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const value = error as { name?: unknown; message?: unknown };
  return (
    value.name === "AbortError" ||
    (typeof value.message === "string" && /cancel|abort/i.test(value.message))
  );
}

async function shareText(text: string, url?: string): Promise<ShareOutcome> {
  if (typeof navigator === "undefined" || typeof navigator.share !== "function") {
    return "unsupported";
  }
  try {
    await navigator.share({ text, url });
    return "shared";
  } catch (error) {
    return isUserCancellation(error) ? "cancelled" : "failed";
  }
}

async function shareImage(blob: Blob, filename: string, text: string): Promise<ShareOutcome> {
  if (typeof navigator === "undefined" || typeof navigator.share !== "function") {
    return "unsupported";
  }
  const file = new File([blob], filename, { type: blob.type || "image/png" });
  const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean };
  const data: ShareData = { files: [file], text };
  if (typeof nav.canShare === "function" && !nav.canShare(data)) return "unsupported";
  try {
    await nav.share(data);
    return "shared";
  } catch (error) {
    return isUserCancellation(error) ? "cancelled" : "failed";
  }
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

async function copyImage(blob: Blob): Promise<boolean> {
  const clipboard = navigator.clipboard as Clipboard & {
    write?: (items: ClipboardItem[]) => Promise<void>;
  };
  const ClipboardItemConstructor = (
    window as unknown as { ClipboardItem?: typeof ClipboardItem }
  ).ClipboardItem;
  if (!clipboard?.write || !ClipboardItemConstructor) return false;
  try {
    await clipboard.write([new ClipboardItemConstructor({ [blob.type || "image/png"]: blob })]);
    return true;
  } catch {
    return false;
  }
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export interface ShareSheetProps {
  card: ShareCardOptions;
  challengeUrl?: string;
  lang: Lang;
  onClose: () => void;
  text: string;
}

export function ShareSheet({ card, challengeUrl, lang, onClose, text }: ShareSheetProps) {
  const [busyAction, setBusyAction] = useState<ShareAction | null>(null);
  const [fallback, setFallback] = useState<Fallback | null>(null);
  const [status, setStatus] = useState<string>("");
  const closeRef = useRef<HTMLButtonElement>(null);
  const outcomeTrackedRef = useRef(false);
  const firstCard = useRef(card);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const copy = COPY[lang];
  const film = usePostcardFilm(card);
  const previewUrl = useMemo(
    () => (fallback?.kind === "image" ? URL.createObjectURL(fallback.blob) : null),
    [fallback],
  );

  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  // The picture itself is the first thing to see, not a list of formats.
  useEffect(() => {
    let url: string | null = null;
    let alive = true;
    void renderShareCard({ ...firstCard.current, format: "square" }).then((blob) => {
      if (!blob || !alive) return;
      url = URL.createObjectURL(blob);
      setPhotoUrl(url);
    });
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, []);

  function resetActionState(): void {
    setFallback(null);
    setStatus("");
  }

  function trackShareOutcome(name: "share_completed" | "share_cancelled"): void {
    if (outcomeTrackedRef.current) return;
    outcomeTrackedRef.current = true;
    trackEvent({ name, props: { surface: "result", context: "result", lang } });
  }

  function closeShareSheet(): void {
    trackShareOutcome("share_cancelled");
    resetActionState();
    onClose();
  }

  function reportOutcome(outcome: ShareOutcome, nextFallback: Fallback): void {
    if (outcome === "shared") {
      trackShareOutcome("share_completed");
      resetActionState();
      onClose();
      return;
    }
    if (outcome === "cancelled") {
      trackShareOutcome("share_cancelled");
      resetActionState();
      onClose();
      return;
    }
    setFallback(nextFallback);
    setStatus(copy.failed);
  }

  async function handleText(): Promise<void> {
    resetActionState();
    setBusyAction("text");
    const outcome = await shareText(text);
    reportOutcome(outcome, { kind: "text", text, label: copy.copy });
    setBusyAction(null);
  }

  async function handleChallenge(): Promise<void> {
    if (!challengeUrl) return;
    resetActionState();
    setBusyAction("challenge");
    const challengeText = `${text}\n${challengeUrl}`;
    const outcome = await shareText(challengeText, challengeUrl);
    reportOutcome(outcome, { kind: "text", text: challengeUrl, label: copy.copy });
    setBusyAction(null);
  }

  async function handleImage(format: "square" | "story"): Promise<void> {
    resetActionState();
    setBusyAction(format);
    const filename = format === "story" ? "foldwink-story.png" : "foldwink.png";
    const blob = await renderShareCard({ ...card, format });
    if (!blob) {
      setStatus(copy.failed);
      setBusyAction(null);
      return;
    }
    const outcome = await shareImage(blob, filename, text);
    reportOutcome(outcome, { kind: "image", blob, filename, label: copy.download });
    setBusyAction(null);
  }

  async function handleFilm(): Promise<void> {
    if (!film.blob) return;
    resetActionState();
    const filename = film.blob.type.includes("mp4") ? "foldwink.mp4" : "foldwink.webm";
    setBusyAction("film");
    const outcome = await shareImage(film.blob, filename, text);
    setBusyAction(null);
    if (outcome === "shared" || outcome === "cancelled") {
      reportOutcome(outcome, { kind: "text", text, label: copy.copy });
      return;
    }
    // Most computers cannot share files: the film is simply handed over.
    downloadBlob(film.blob, filename);
    trackShareOutcome("share_completed");
    setStatus(copy.filmSaved);
  }

  async function handleCopy(): Promise<void> {
    if (!fallback) return;
    const copied =
      fallback.kind === "text" ? await copyText(fallback.text) : await copyImage(fallback.blob);
    if (copied) trackShareOutcome("share_completed");
    setStatus(copied ? copy.copied : copy.failed);
  }

  function handleDownload(): void {
    if (fallback?.kind !== "image") return;
    try {
      downloadBlob(fallback.blob, fallback.filename);
      trackShareOutcome("share_completed");
      setStatus(copy.downloaded);
    } catch {
      setStatus(copy.failed);
    }
  }

  const isBusy = busyAction !== null;
  const actions: {
    id: ShareAction;
    icon: FoldwinkIconName;
    label: string;
    run: () => void;
    disabled?: boolean;
  }[] = [
    film.state === "none"
      ? {
          id: "square",
          icon: "picture",
          label: copy.square,
          run: () => void handleImage("square"),
        }
      : {
          id: "film",
          icon: "film",
          label: copy.film,
          run: () => void handleFilm(),
          disabled: film.state === "recording",
        },
    { id: "story", icon: "phone", label: copy.story, run: () => void handleImage("story") },
    { id: "text", icon: "text", label: copy.text, run: () => void handleText() },
  ];
  if (challengeUrl) {
    actions.push({
      id: "challenge",
      icon: "link",
      label: copy.challenge,
      run: () => void handleChallenge(),
    });
  }

  return (
    <DialogShell
      onClose={closeShareSheet}
      titleId="share-sheet-title"
      initialFocusRef={closeRef}
      panelClassName="max-w-md p-4 sm:p-5"
      testId="share-sheet-dialog"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 id="share-sheet-title" className="fw-display text-2xl font-bold text-text">
          {copy.title}
        </h2>
        <button
          ref={closeRef}
          type="button"
          onClick={closeShareSheet}
          aria-label={copy.close}
          className="-mr-2 -mt-2 min-h-11 min-w-11 rounded-full text-2xl leading-none text-muted hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          data-testid="share-sheet-close"
        >
          ×
        </button>
      </div>

      {!fallback && (
        <div className="fw-share-photo" data-film={film.state !== "none"} aria-hidden="true">
          {film.state === "none" && photoUrl && (
            <img src={photoUrl} alt="" data-testid="share-sheet-photo" />
          )}
          {film.state === "recording" && <canvas ref={film.canvasRef} />}
          {film.url && (
            <video
              src={film.url}
              autoPlay
              loop
              muted
              playsInline
              data-testid="share-sheet-film"
            />
          )}
        </div>
      )}

      <div className="fw-share-actions">
        {actions.map(({ id, icon, label, run, disabled }) => (
          <button
            key={id}
            type="button"
            onClick={run}
            disabled={isBusy || disabled}
            data-busy={busyAction === id || (id === "film" && film.state === "recording")}
            data-testid={`share-sheet-action-${id}`}
          >
            <span aria-hidden="true">
              <FoldwinkIcon name={icon} size={24} />
            </span>
            {label}
          </button>
        ))}
      </div>

      <div className="mt-3" aria-live="polite" data-testid="share-sheet-status">
        {status && <p className="text-sm text-muted">{status}</p>}
        {fallback?.kind === "text" && (
          <div className="mt-2 space-y-2">
            <textarea
              readOnly
              value={fallback.text}
              rows={4}
              aria-label={fallback.label}
              className="w-full rounded-lg border border-line bg-surface p-2 text-xs text-text"
              data-testid="share-sheet-manual-text"
            />
            <Button
              variant="secondary"
              className="w-full"
              onClick={handleCopy}
              data-testid="share-sheet-copy-fallback"
            >
              {fallback.label}
            </Button>
          </div>
        )}
        {fallback?.kind === "image" && previewUrl && (
          <div className="mt-2 space-y-2">
            <img
              src={previewUrl}
              alt={copy.preview}
              className="mx-auto max-h-44 rounded-lg border border-line"
              data-testid="share-sheet-image-preview"
            />
            <div className="grid gap-2 sm:grid-cols-2">
              <Button
                variant="secondary"
                onClick={handleCopy}
                data-testid="share-sheet-copy-fallback"
              >
                {copy.copyImage}
              </Button>
              <Button onClick={handleDownload} data-testid="share-sheet-download-fallback">
                {copy.download}
              </Button>
            </div>
          </div>
        )}
      </div>
    </DialogShell>
  );
}
