import { useEffect, useRef, useState } from "react";
import { useFeedback } from "../../feedback/useFeedback";
import { useProgressionStrings } from "../../i18n/progressionStrings";
import { companionForm } from "../../progression/companion";
import { CompanionCrane } from "./CompanionCrane";
import { FoxFigure } from "./FoxFigure";

interface Props {
  folds: number;
  /** 0 = no fox in sight, 1 = it sits on the desk. */
  foxApproach: number;
  foxBeaten: boolean;
  onOpenFox: () => void;
}

const NUMBER_MS = 2400;
const STARTLE_MS = 700;

/** The player's crane on the desk, and whoever is creeping up to it. */
export function MenuCompanion({ folds, foxApproach, foxBeaten, onOpenFox }: Props) {
  const s = useProgressionStrings();
  const feedback = useFeedback();
  const [taps, setTaps] = useState(0);
  const [numberShown, setNumberShown] = useState(false);
  const [startled, setStartled] = useState(false);
  const timers = useRef<{ number?: number; startle?: number }>({});
  useEffect(() => {
    const running = timers.current;
    return () => {
      window.clearTimeout(running.number);
      window.clearTimeout(running.startle);
    };
  }, []);

  const form = s.forms[companionForm(folds).id];
  const foxIsHere = foxApproach >= 1;

  const touchCrane = () => {
    feedback("tabReveal");
    setTaps((n) => n + 1);
    setNumberShown(true);
    window.clearTimeout(timers.current.number);
    timers.current.number = window.setTimeout(() => setNumberShown(false), NUMBER_MS);
  };

  const touchFox = () => {
    if (foxIsHere) {
      feedback("submit");
      onOpenFox();
      return;
    }
    feedback("tabReveal");
    setStartled(true);
    window.clearTimeout(timers.current.startle);
    timers.current.startle = window.setTimeout(() => setStartled(false), STARTLE_MS);
  };

  const hidden = (1 - foxApproach) * 78 + (startled ? 16 : 0);

  return (
    <div
      className="relative h-40 w-full max-w-[24rem] overflow-hidden"
      data-testid="menu-companion"
    >
      <button
        type="button"
        onClick={touchCrane}
        aria-label={s.companionAria(form, folds)}
        className="absolute left-[38%] top-0 -translate-x-1/2 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        data-testid="menu-crane"
      >
        <CompanionCrane folds={folds} size={148} flutterKey={taps} />
      </button>
      <div
        className={`pointer-events-none absolute bottom-0 left-[38%] -translate-x-1/2 whitespace-nowrap text-xs font-semibold text-muted transition-opacity duration-500 ${
          numberShown ? "opacity-100" : "opacity-0"
        }`}
        aria-hidden="true"
      >
        {form} · {s.folds(folds)}
      </div>
      {foxApproach > 0 && (
        <button
          type="button"
          onClick={touchFox}
          aria-label={foxIsHere ? s.fox : s.foxRustle}
          className="absolute bottom-2 right-0 rounded-2xl transition-transform duration-500 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none"
          style={{ transform: `translateX(${hidden}%)` }}
          data-testid="menu-fox"
          data-arrived={foxIsHere}
        >
          <FoxFigure
            size={124}
            shadow={foxIsHere ? 0 : 1 - foxApproach * 0.35}
            unfold={foxBeaten ? 1 : 0}
          />
        </button>
      )}
    </div>
  );
}
