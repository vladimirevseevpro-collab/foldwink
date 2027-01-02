import { useEffect, useRef, useState } from "react";
import { useLivingFigures } from "../../figures/bookFigures";
import { useGameStore } from "../../game/state/appStore";
import { useFeedback } from "../../feedback/useFeedback";
import { useProgressionStrings } from "../../i18n/progressionStrings";
import type { View } from "../../popup/stage";
import { companionForm } from "../../progression/companion";
import {
  ARRIVAL,
  BOARD,
  foldingAt,
  MENU_BOOK as BOOK,
  ROUND,
  STROKES,
} from "../../popup/flight";
import { BIRD_DONE, birdPose, CRANE_DONE, growthPose, type BirdPose } from "../../popup/growth";
import { mix, ramp } from "../../popup/vec";
import { FlatCrane } from "./FlatCrane";
import { FlatFox } from "./FlatFox";
import { FlatOwl } from "./FlatOwl";
import { openingScene, usePaper } from "./paperStage";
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
/** The scene sways this long after a touch. */
const BOUNCE_S = 2;
const OPEN_S = 1.7;
const GROW_S = 1.9;

/** What the crane looked like when the book was last closed. */
let foldsLastSeen: number | null = null;

const doneFrame = ({ model }: BirdPose) => (model === "bird" ? BIRD_DONE : CRANE_DONE);

/** Until it is a bird, a touched sheet dreams of it: folds, flies a round, and unfolds again. */
function dream(sheet: BirdPose, t: number): { bird: BirdPose; round: number; over: boolean } {
  const back = BOARD.folded + ROUND;
  const fold = foldingAt(t) * (1 - ramp(back, back + 0.9, t));
  return {
    bird: { ...sheet, frame: mix(sheet.frame, doneFrame(sheet), fold) },
    round: t - BOARD.folded,
    over: t > back + 0.9,
  };
}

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
  const touchedAt = useRef(-Infinity);
  const roundAt = useRef(-Infinity);
  /** The opening scene has just shown this book open, so it is open already. */
  const handedOver = useRef<boolean | null>(null);
  const wokenAt = useRef(0);
  const [seen] = useState(() => foldsLastSeen ?? folds);
  const [firstOpening] = useState(() => foldsLastSeen === null);
  useEffect(() => {
    foldsLastSeen = folds;
  }, [folds]);
  const timers = useRef<{ number?: number; startle?: number; strokes?: number[] }>({});
  useEffect(() => {
    const running = timers.current;
    return () => {
      window.clearTimeout(running.number);
      window.clearTimeout(running.startle);
      running.strokes?.forEach((timer) => window.clearTimeout(timer));
    };
  }, []);

  const form = s.forms[companionForm(folds).id];
  const foxIsHere = foxApproach >= 1;
  const owlIsHere = owlApproach >= 1;

  /** Sends the crane on its round, unless it is still out there. */
  const takeOff = () => {
    const now = clock.current;
    flutterAt.current = now;
    // A click by keyboard has no pointer, and the book should bounce all the same.
    touchedAt.current = now;
    const whole = birdPose(folds);
    const isBird = whole.frame >= doneFrame(whole);
    if (now - roundAt.current < (isBird ? ROUND : BOARD.folded + ROUND + 0.9)) return null;
    roundAt.current = now;
    const leap = (isBird ? 0 : BOARD.folded) + 0.2;
    timers.current.strokes = STROKES.map((at) =>
      window.setTimeout(() => feedback("flutter"), (leap + at) * 1000),
    );
    return isBird ? "tabReveal" : "fold";
  };

  const touchCrane = (sound: "tabReveal" | "fold" | null) => {
    feedback(sound ?? "tabReveal");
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
    handedOver.current ??= openingScene.left;
    openingScene.left = false;
    const length = firstOpening ? OPEN_S : OPEN_S / 2;
    const opening = still || handedOver.current ? 1 : Math.min(1, time / length);
    const open = 1 - Math.pow(1 - opening, 3);
    const grown = still || seen === folds ? 1 : Math.min(1, (time - OPEN_S / 2) / GROW_S);
    const flutter = Math.max(0, 1 - (time - flutterAt.current) / FLUTTER_S);
    const touched = time - touchedAt.current;
    const resting = grown < 1 ? growthPose(seen, folds, grown) : birdPose(folds);
    const isBird = resting.frame >= doneFrame(resting);
    const sinceTouch = time - roundAt.current;
    const dreamt = !isBird && sinceTouch >= 0 ? dream(resting, sinceTouch) : null;
    const flying = isBird ? sinceTouch < ROUND : dreamt !== null && !dreamt.over;
    const arriving = handedOver.current && isBird && time < ARRIVAL;
    // Every row of cards stands up a moment after the one behind it.
    const rising = !still && !handedOver.current && time < length + 2;
    const dozing = !still && time - wokenAt.current > DOZE_S;
    return {
      kind: "book",
      time,
      look,
      open,
      zoom: BOOK.zoom,
      headroom: BOOK.sky / (BOOK.height + BOOK.sky),
      smooth: rising || grown < 1 || touched < BOUNCE_S || flying || arriving,
      touched: touched < BOUNCE_S ? touched : undefined,
      round: flying ? (dreamt ? dreamt.round : sinceTouch) : undefined,
      arriving: arriving ? time : undefined,
      opening: rising
        ? { fall: 0, landed: 9, rising: (time - length * 0.3) * (OPEN_S / length), leaving: 0 }
        : undefined,
      joy: flutter,
      figures,
      bird: flying && dreamt ? dreamt.bird : resting,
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
        className="relative flow-root w-full max-w-[24rem]"
        data-testid="menu-companion"
        onPointerDown={() => {
          wokenAt.current = clock.current;
          touchedAt.current = clock.current;
        }}
      >
        <div className="flow-root" style={{ marginTop: `${(-100 * BOOK.sky) / BOOK.width}%` }}>
          <PopupCanvas
            width={BOOK.width}
            height={BOOK.height + BOOK.sky}
            view={drawBook}
            fluid
          />
        </div>
        <button
          type="button"
          onClick={() => {
            touchCrane(takeOff());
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
        onClick={() => touchCrane(null)}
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
