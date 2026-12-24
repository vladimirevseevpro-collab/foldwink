import { useRef } from "react";
import { useGameStore } from "../game/state/appStore";
import { useLang } from "../i18n/useLanguage";
import { useFeedback } from "../feedback/useFeedback";
import { DialogShell } from "./DialogShell";
import { WaxSeal } from "./passport/WaxSeal";
import "../styles/share.css";

const COPY = {
  en: {
    title: "Mastery Challenge",
    condition: "One mistake is forgiven. The second one ends it.",
    start: "Start challenge",
    cancel: "Not now",
  },
  ru: {
    title: "Испытание",
    condition: "Одну ошибку простят. Вторая всё закончит.",
    start: "Сломать печать",
    cancel: "Не сейчас",
  },
  de: {
    title: "Meisterprüfung",
    condition: "Ein Fehler wird verziehen. Der zweite beendet alles.",
    start: "Siegel brechen",
    cancel: "Nicht jetzt",
  },
};

interface IronContractModalProps {
  onClose: () => void;
}

/**
 * Compatibility name for the existing surface. The wager-based contract is
 * retired: this now launches an attempt-bound, no-penalty mastery challenge.
 */
export function IronContractModal({ onClose }: IronContractModalProps) {
  const startMastery = useGameStore((s) => s.startMastery);
  const lang = useLang();
  const feedback = useFeedback();
  const startButtonRef = useRef<HTMLButtonElement>(null);

  const handleStart = () => {
    feedback("sealBreak");
    onClose();
    startMastery();
  };

  const copy = COPY[lang];

  return (
    <DialogShell
      onClose={onClose}
      titleId="mastery-dialog-title"
      descriptionId="mastery-dialog-description"
      initialFocusRef={startButtonRef}
      panelClassName="max-w-sm px-6 pb-6 pt-9 text-center"
      testId="mastery-dialog"
    >
      <h3 id="mastery-dialog-title" className="fw-display text-3xl font-extrabold">
        {copy.title}
      </h3>
      <p
        id="mastery-dialog-description"
        className="fw-hand mx-auto mt-4 max-w-[17rem] text-2xl"
      >
        {copy.condition}
      </p>
      <button
        ref={startButtonRef}
        type="button"
        onClick={handleStart}
        className="fw-break-seal"
        data-testid="mastery-start"
      >
        <WaxSeal sealId="seal_palimpsest" size={112} />
        <span>{copy.start}</span>
      </button>
      <button
        type="button"
        onClick={onClose}
        className="mt-3 min-h-11 px-4 text-sm text-muted hover:text-text"
      >
        {copy.cancel}
      </button>
    </DialogShell>
  );
}
