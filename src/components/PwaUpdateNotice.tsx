import { useState, useSyncExternalStore } from "react";
import { useLang } from "../i18n/useLanguage";
import { flushGamePersistence } from "../game/state/appStore";
import {
  dismissServiceWorkerUpdate,
  getServiceWorkerUpdateState,
  requestServiceWorkerUpdate,
  subscribeToServiceWorkerUpdate,
} from "../pwa/updateLifecycle";

export function PwaUpdateNotice() {
  const update = useSyncExternalStore(
    subscribeToServiceWorkerUpdate,
    getServiceWorkerUpdateState,
    getServiceWorkerUpdateState,
  );
  const lang = useLang();
  const [flushFailed, setFlushFailed] = useState(false);
  const [flushing, setFlushing] = useState(false);

  if (!update.available) return null;

  const copy =
    lang === "ru"
      ? {
          title: "Есть свежая версия",
          body: "Прогресс останется на месте.",
          now: "Обновить",
          later: "Позже",
          error:
            "Пока не получилось сохранить игру. Не закрывай вкладку и попробуй чуть позже.",
        }
      : lang === "de"
        ? {
            title: "Eine neue Version ist da",
            body: "Dein Fortschritt bleibt erhalten.",
            now: "Aktualisieren",
            later: "Später",
            error:
              "Das Speichern konnte nicht bestätigt werden. Lass den Tab geöffnet und versuche es später erneut.",
          }
        : {
            title: "A fresh version is here",
            body: "Your progress stays where it is.",
            now: "Update",
            later: "Later",
            error:
              "Saved progress could not be confirmed. Keep this tab open and try again later.",
          };

  return (
    <aside
      className="fw-sheet mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 text-left"
      role="status"
      aria-live="polite"
      data-testid="pwa-update-notice"
    >
      <div className="min-w-0 flex-1">
        <div className="fw-display text-lg font-bold">{copy.title}</div>
        <p className="text-xs text-muted">{copy.body}</p>
      </div>
      {flushFailed && (
        <p className="order-last w-full text-xs font-semibold text-danger" role="alert">
          {copy.error}
        </p>
      )}
      <div className="flex gap-2">
        <button
          type="button"
          className="min-h-11 rounded-md bg-accent px-4 text-sm font-bold text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accentHi"
          onClick={() => {
            setFlushFailed(false);
            setFlushing(true);
            void flushGamePersistence()
              .then((saved) => {
                if (!saved) {
                  setFlushFailed(true);
                  return;
                }
                requestServiceWorkerUpdate();
              })
              .catch(() => setFlushFailed(true))
              .finally(() => setFlushing(false));
          }}
          disabled={update.activating || flushing}
        >
          {update.activating || flushing ? "…" : copy.now}
        </button>
        <button
          type="button"
          className="min-h-11 rounded-md px-3 text-sm font-semibold text-muted hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          onClick={dismissServiceWorkerUpdate}
          disabled={update.activating || flushing}
        >
          {copy.later}
        </button>
      </div>
    </aside>
  );
}
