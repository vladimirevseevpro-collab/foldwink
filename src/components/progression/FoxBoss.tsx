import { useEffect, useRef, useState } from "react";
import {
  findMatchingPalimpsestGroup,
  getPalimpsestPuzzle,
  isPalimpsestOneAway,
} from "../../puzzles/palimpsest";

import { useTune } from "../../audio/useSound";
import { useFeedback } from "../../feedback/useFeedback";
import {
  completePalimpsestResume,
  loadPalimpsestResume,
  savePalimpsestResume,
} from "../../game/state/appStore";
import { MAX_MISTAKES } from "../../game/types/game";
import { useProgressionStrings } from "../../i18n/progressionStrings";
import { useLang } from "../../i18n/useLanguage";
import { loadArchivistProfile } from "../../progression/archivistProfile";
import { FOX_BOSS } from "../../progression/bosses";
import { Button } from "../Button";
import { DialogShell } from "../DialogShell";
import { BossBoard, shuffled, solvedGroupIndex, type BossFlash } from "./BossBoard";
import { EmberMark } from "./Ember";
import { CompanionCrane } from "./CompanionCrane";
import { FoxFigure } from "./FoxFigure";

interface Props {
  onClose: () => void;
}

type Stage = "obverse" | "obverse_done" | "reverse" | "completed";

const STEPS_TO_SLEEP = 8;
const FLASH_MS = 900;
/** The solved side rests for a moment before the sheet turns. */
const REST_BEFORE_TURN_MS = 1300;
const HALF_TURN_MS = 320;

/**
 * Chapter one's boss. Every group found makes the fox sleepier; halfway through
 * the sheet with the words turns over, so the same sixteen have to be read
 * another way.
 */
export function FoxBoss({ onClose }: Props) {
  const lang = useLang();
  const s = useProgressionStrings();
  const feedback = useFeedback();
  const [puzzle] = useState(() => getPalimpsestPuzzle(lang));
  const [restored] = useState(() => loadPalimpsestResume(lang, puzzle.id));
  const tune = useTune(puzzle.id);
  const [fight] = useState(() => Date.now());
  useEffect(() => tune.quiet, [tune]);
  const [foldsBefore] = useState(() => loadArchivistProfile().xp);

  const [stage, setStage] = useState<Stage>(restored?.stage ?? "obverse");
  const [order, setOrder] = useState(() => restored?.order ?? shuffled(puzzle.allWords));
  const [selection, setSelection] = useState<string[]>(() => restored?.selection ?? []);
  const [solvedIds, setSolvedIds] = useState<string[]>(() => restored?.solvedGroupIds ?? []);
  const [mistakes, setMistakes] = useState(restored?.mistakesUsed ?? 0);
  const [flash, setFlash] = useState<BossFlash>(null);
  const [turning, setTurning] = useState(false);
  const [ended, setEnded] = useState(false);
  const [rewarded, setRewarded] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const completed = useRef(false);

  const layer = stage === "reverse" || stage === "completed" ? puzzle.reverse : puzzle.obverse;
  const lost = mistakes >= MAX_MISTAKES;
  const lulled = (layer === puzzle.reverse ? 4 : 0) + solvedIds.length;

  useEffect(() => {
    if (stage === "completed") {
      if (completed.current) return;
      completed.current = true;
      setRewarded(completePalimpsestResume(lang, puzzle.id));
      return;
    }
    savePalimpsestResume({
      puzzleId: puzzle.id,
      language: lang,
      stage,
      order,
      selection,
      solvedGroupIds: solvedIds,
      mistakesUsed: mistakes,
      savedAt: Date.now(),
    });
  }, [lang, mistakes, order, puzzle.id, selection, solvedIds, stage]);

  // The last group stays in view for a moment before the closing scene.
  useEffect(() => {
    if (stage !== "completed") return;
    const timer = window.setTimeout(() => setEnded(true), REST_BEFORE_TURN_MS);
    return () => window.clearTimeout(timer);
  }, [stage]);

  useEffect(() => {
    if (!flash) return;
    const timer = window.setTimeout(() => setFlash(null), FLASH_MS);
    return () => window.clearTimeout(timer);
  }, [flash]);

  // Also runs when a game was closed right before the turn and is reopened.
  useEffect(() => {
    if (stage !== "obverse_done") return;
    const lift = window.setTimeout(() => {
      setTurning(true);
      feedback("tabReveal");
    }, REST_BEFORE_TURN_MS);
    const land = window.setTimeout(() => {
      setStage("reverse");
      setSolvedIds([]);
      setSelection([]);
      setMistakes(0);
      setOrder(shuffled(puzzle.allWords));
      setTurning(false);
      feedback("submit");
    }, REST_BEFORE_TURN_MS + HALF_TURN_MS);
    return () => {
      window.clearTimeout(lift);
      window.clearTimeout(land);
    };
  }, [feedback, puzzle.allWords, stage]);

  const groupOf = (word: string) => solvedGroupIndex(layer, solvedIds, word);
  const frozen = lost || turning || stage === "obverse_done" || stage === "completed";

  const toggle = (word: string) => {
    if (frozen || groupOf(word) >= 0) return;
    if (selection.includes(word)) {
      setSelection(selection.filter((w) => w !== word));
      feedback("deselect");
    } else if (selection.length < 4) {
      setSelection([...selection, word]);
      feedback("select");
    }
  };

  const submit = () => {
    if (frozen || selection.length !== 4) return;
    const match = findMatchingPalimpsestGroup(selection, layer);
    if (!match) {
      const near = isPalimpsestOneAway(selection, layer);
      const used = mistakes + 1;
      setMistakes(used);
      setFlash(near ? "one-away" : "wrong");
      feedback(used >= MAX_MISTAKES ? "loss" : near ? "oneAway" : "wrong");
      return;
    }
    const nextSolved = [...solvedIds, match.id];
    setSolvedIds(nextSolved);
    setSelection([]);
    setFlash("correct");
    // Solved groups settle at the top in the order they were found.
    const settled = nextSolved.flatMap(
      (id) => layer.groups.find((group) => group.id === id)?.items ?? [],
    );
    setOrder([...settled, ...order.filter((word) => !settled.includes(word))]);
    const over = nextSolved.length === 4 && stage === "reverse";
    tune.play({
      parts: nextSolved.length,
      whole: over,
      eventKey: `fox:${fight}:${attempt}:${layer.name}:${nextSolved.length}`,
    });
    if (nextSolved.length < 4) {
      feedback("correct");
    } else {
      feedback("win");
      setStage(stage === "obverse" ? "obverse_done" : "completed");
    }
  };

  const retry = () => {
    setAttempt(attempt + 1);
    setMistakes(0);
    setSelection([]);
    setSolvedIds([]);
    setFlash(null);
    setOrder(shuffled(puzzle.allWords));
    feedback("tabReveal");
  };

  const shuffleRest = () => {
    const rest = shuffled(order.filter((word) => groupOf(word) < 0));
    setOrder([...order.filter((word) => groupOf(word) >= 0), ...rest]);
    feedback("deselect");
  };

  const message = lost
    ? s.foxFoldsBack
    : stage === "reverse" && solvedIds.length === 0
      ? s.foxTurned
      : "";

  return (
    <DialogShell
      onClose={onClose}
      titleId="fox-title"
      testId="palimpsest-modal"
      closeOnBackdrop={false}
      surface="mat"
      panelClassName="relative max-w-lg p-3 text-center sm:p-5"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label={s.close}
        className="absolute right-2 top-2 z-10 grid h-11 w-11 place-items-center rounded-lg text-lg text-muted hover:bg-surfaceHi hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        data-testid="palimpsest-close"
      >
        <span aria-hidden="true">×</span>
      </button>

      <div
        className="flex justify-center"
        role="img"
        aria-label={s.foxHealth(lulled, STEPS_TO_SLEEP)}
      >
        <FoxFigure size={ended ? 210 : 136} sleep={lost ? 0 : lulled / STEPS_TO_SLEEP} />
      </div>

      {ended ? (
        <div className="px-2 pb-2" data-testid="palimpsest-completed-view">
          <h2 id="fox-title" className="fw-display text-xl font-bold text-text">
            {s.foxBeaten}
          </h2>
          <p className="mt-1 text-sm text-muted">{s.foxBeatenDetail}</p>
          {rewarded && (
            <div className="mt-2 flex items-center justify-center gap-3">
              <CompanionCrane
                folds={foldsBefore + FOX_BOSS.folds}
                from={foldsBefore}
                size={104}
              />
              <span className="text-lg font-bold text-accent">+{s.folds(FOX_BOSS.folds)}</span>
            </div>
          )}
          {rewarded && (
            <div
              className="mt-3 flex items-center justify-center gap-3 text-sm text-text"
              data-testid="fox-gift"
            >
              <EmberMark state="ready" />
              {s.warmthStays}
            </div>
          )}
          <Button className="mt-4 w-full" onClick={onClose}>
            {s.toDesk}
          </Button>
        </div>
      ) : (
        <>
          <h2 id="fox-title" className="sr-only">
            {s.fox}
          </h2>
          <BossBoard
            label={s.fox}
            layer={layer}
            boardKey={layer.name}
            deal={layer.name === "reverse"}
            order={order}
            selection={selection}
            solvedIds={solvedIds}
            mistakes={mistakes}
            flash={flash}
            frozen={frozen}
            lost={lost}
            message={message}
            turnMs={HALF_TURN_MS}
            turning={turning}
            retryTestId="palimpsest-retry-button"
            onToggle={toggle}
            onSubmit={submit}
            onClear={() => {
              setSelection([]);
              feedback("deselect");
            }}
            onShuffle={shuffleRest}
            onRetry={retry}
          />
        </>
      )}
    </DialogShell>
  );
}
