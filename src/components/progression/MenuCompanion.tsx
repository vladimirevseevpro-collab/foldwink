import { useEffect, useRef, useState } from "react";
import { useLivingFigures } from "../../figures/bookFigures";
import { useGameStore } from "../../game/state/appStore";
import { useFeedback } from "../../feedback/useFeedback";
import { useProgressionStrings } from "../../i18n/progressionStrings";
import type { View } from "../../popup/stage";
import { companionForm } from "../../progression/companion";
import { birdPose, growthPose } from "../../popup/growth";
import { FlatCrane } from "./FlatCrane";
import { FlatFox } from "./FlatFox";
import { FlatOwl } from "./FlatOwl";
import { usePaper } from "./paperStage";
import { PopupCanvas } from "./PopupCanvas";

interface Props {
  folds: number;
  /** 0 = no fox in sight, 1 = it sits on the desk. */
  foxApproach: number;
  foxBeaten: boolean;
  onOpenFox: () => void;
  /** The owl is heard of only once the fox sleeps. */
  owlApproach: number;
  owlBeaten: boolean;
  onOpenOwl: () => void;
}

const NUMBER_MS = 2400;
const STARTLE_MS = 700;
/** Without a touch for this long the fox nods off. */
const DOZE_S = 25;
const FLUTTER_S = 1.3;
const OPEN_S = 1.7;
const GROW_S = 1.9;

/** What the crane looked like when the book was last closed. */
let foldsLastSeen: number | null = null;

/** The player's crane on the desk, and whoever is creeping up to it. */
export function MenuCompanion({
  folds,
  foxApproach,
  foxBeaten,
  onOpenFox,
  owlApproach,
  owlBeaten,
  onOpenOwl,
}: Props) {
  const s = useProgressionStrings();
  const feedback = useFeedback();
  const [taps, setTaps] = useState(0);
  const [numberShown, setNumberShown] = useState(false);
  const [startled, setStartled] = useState<"fox" | "owl" | null>(null);
  const paper = usePaper();
  const figures = useLivingFigures(useGameStore((state) => state.stats.solvedPuzzleIds));
  const flutterAt = useRef(-Infinity);
  const wokenAt = useRef(0);
  const [seen] = useState(() => foldsLastSeen ?? folds);
  const [firstOpening] = useState(() => foldsLastSeen === null);
  useEffect(() => {
    foldsLastSeen = folds;
  }, [folds]);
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
  const owlIsHere = owlApproach >= 1;

  const touchCrane = () => {
    feedback("tabReveal");
    setTaps((n) => n + 1);
    setNumberShown(true);
    window.clearTimeout(timers.current.number);
    timers.current.number = window.setTimeout(() => setNumberShown(false), NUMBER_MS);
  };

  const touchBeast = (beast: "fox" | "owl") => {
    if (beast === "fox" ? foxIsHere : owlIsHere) {
      feedback("submit");
      (beast === "fox" ? onOpenFox : onOpenOwl)();
      return;
    }
    feedback("tabReveal");
    setStartled(beast);
    window.clearTimeout(timers.current.startle);
    timers.current.startle = window.setTimeout(() => setStartled(null), STARTLE_MS);
  };

  const label = (
    <div
      className={`pointer-events-none absolute bottom-0 left-[38%] -translate-x-1/2 whitespace-nowrap text-xs font-semibold text-text transition-opacity duration-500 ${
        numberShown ? "opacity-100" : "opacity-0"
      }`}
      aria-hidden="true"
    >
      {form} · {s.folds(folds)}
    </div>
  );

  const clock = useRef(0);
  const drawBook = (time: number, look: number, still: boolean): View => {
    clock.current = time;
    const opening = still ? 1 : Math.min(1, time / (firstOpening ? OPEN_S : OPEN_S / 2));
    const open = 1 - Math.pow(1 - opening, 3);
    const grown = still || seen === folds ? 1 : Math.min(1, (time - OPEN_S / 2) / GROW_S);
    const flutter = Math.max(0, 1 - (time - flutterAt.current) / FLUTTER_S);
    const dozing = !still && time - wokenAt.current > DOZE_S;
    return {
      kind: "book",
      time,
      look,
      open,
      zoom: 0.86,
      smooth: opening < 1 || grown < 1,
      joy: flutter,
      figures,
      bird: grown < 1 ? growthPose(seen, folds, grown) : birdPose(folds),
      fox:
        foxApproach > 0
          ? {
              near: foxApproach >= 1 ? 1 : foxApproach * 0.45,
              asleep: foxBeaten || (foxIsHere && dozing),
              startled: startled === "fox" ? 1 : 0,
            }
          : undefined,
      owl:
        owlApproach > 0
          ? {
              near: owlIsHere ? 1 : owlApproach * 0.45,
              asleep: owlBeaten || (owlIsHere && dozing),
              startled: startled === "owl" ? 1 : 0,
            }
          : undefined,
    };
  };

  if (paper)
    return (
      <div
        className="relative w-full max-w-[24rem]"
        data-testid="menu-companion"
        onPointerDown={() => {
          wokenAt.current = clock.current;
        }}
      >
        <PopupCanvas width={384} height={246} view={drawBook} fluid />
        <button
          type="button"
          onClick={() => {
            flutterAt.current = clock.current;
            touchCrane();
          }}
          aria-label={s.companionAria(form, folds)}
          className="absolute bottom-[14%] left-[8%] h-[62%] w-[42%] rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          data-testid="menu-crane"
        />
        {foxApproach > 0 && (
          <button
            type="button"
            onClick={() => touchBeast("fox")}
            aria-label={foxIsHere ? s.fox : s.foxRustle}
            className="absolute bottom-[14%] right-[8%] h-[72%] w-[40%] rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            data-testid="menu-fox"
            data-arrived={foxIsHere}
          />
        )}
        {owlApproach > 0 && (
          <button
            type="button"
            onClick={() => touchBeast("owl")}
            aria-label={owlIsHere ? s.owl : s.owlHoots}
            className={`absolute rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              owlIsHere
                ? "left-[68%] top-0 h-[34%] w-[21%]"
                : "left-[45%] top-[2%] h-[26%] w-[28%]"
            }`}
            data-testid="menu-owl"
            data-arrived={owlIsHere}
          />
        )}
        {label}
      </div>
    );

  const owlHidden = (1 - owlApproach) * 74 + (startled === "owl" ? 16 : 0);
  const hidden = (1 - foxApproach) * 78 + (startled === "fox" ? 16 : 0);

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
        <FlatCrane folds={folds} size={148} flutterKey={taps} />
      </button>
      {label}
      {owlApproach > 0 && (
        <button
          type="button"
          onClick={() => touchBeast("owl")}
          aria-label={owlIsHere ? s.owl : s.owlHoots}
          className="absolute left-0 top-0 z-10 rounded-2xl transition-transform duration-500 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none"
          style={{ transform: `translateX(${-owlHidden}%)` }}
          data-testid="menu-owl"
          data-arrived={owlIsHere}
        >
          <FlatOwl
            size={92}
            shadow={owlIsHere ? 0 : 1 - owlApproach * 0.35}
            sleep={owlBeaten ? 1 : 0}
          />
        </button>
      )}
      {foxApproach > 0 && (
        <button
          type="button"
          onClick={() => touchBeast("fox")}
          aria-label={foxIsHere ? s.fox : s.foxRustle}
          className="absolute bottom-2 right-0 rounded-2xl transition-transform duration-500 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none"
          style={{ transform: `translateX(${hidden}%)` }}
          data-testid="menu-fox"
          data-arrived={foxIsHere}
        >
          <FlatFox
            size={124}
            shadow={foxIsHere ? 0 : 1 - foxApproach * 0.35}
            sleep={foxBeaten ? 1 : 0}
          />
        </button>
      )}
    </div>
  );
}
