/**
 * Object Name : OwlBoss.tsx
 * Description : The fight with the Owl, boss of chapter two
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 01.01.2027
 *
 * Purpose:
 * The Owl bends one rule: its night has three puzzles, and the four mistakes have
 * to last for all of them. Every group found brings the dawn closer, and the Owl
 * gets sleepier.
 */
import { useEffect, useRef, useState } from "react";
import { PARTS } from "../../audio/melody";
import { useTune } from "../../audio/useSound";
import { useFeedback } from "../../feedback/useFeedback";
import { completeOwlResume, loadOwlResume, saveOwlResume } from "../../game/state/appStore";
import { MAX_MISTAKES } from "../../game/types/game";
import { useProgressionStrings } from "../../i18n/progressionStrings";
import { useLang } from "../../i18n/useLanguage";
import { loadArchivistProfile } from "../../progression/archivistProfile";
import { OWL_BOSS } from "../../progression/bosses";
import { OWL_NIGHTS } from "../../puzzles/owlNight";
import { findMatchingPalimpsestGroup, isPalimpsestOneAway } from "../../puzzles/palimpsest";
import { Button } from "../Button";
import { DialogShell } from "../DialogShell";
import { BossBoard, shuffled, solvedGroupIndex, type BossFlash } from "./BossBoard";
import { CompanionCrane } from "./CompanionCrane";
import { OwlFigure } from "./OwlFigure";
import { SeamMark } from "./Seam";

interface Props {
  onClose: () => void;
}

const FLASH_MS = 900;
/** A solved board rests for a moment before the next one comes. */
const REST_MS = 1300;
const HALF_TURN_MS = 320;

export function OwlBoss({ onClose }: Props) {
  const lang = useLang();
  const s = useProgressionStrings();
  const feedback = useFeedback();
  const night = OWL_NIGHTS[lang];
  const [restored] = useState(() => loadOwlResume(lang, night.id));
  const tune = useTune(night.id);
  const [fight] = useState(() => Date.now());
  useEffect(() => tune.quiet, [tune]);
  const [foldsBefore] = useState(() => loadArchivistProfile().xp);

  const [round, setRound] = useState(restored?.round ?? 0);
  const [order, setOrder] = useState(() => restored?.order ?? wordsOf(0));
  const [selection, setSelection] = useState<string[]>(() => restored?.selection ?? []);
  const [solvedIds, setSolvedIds] = useState<string[]>(() => restored?.solvedGroupIds ?? []);
  const [mistakes, setMistakes] = useState(restored?.mistakesUsed ?? 0);
  const [flash, setFlash] = useState<BossFlash>(null);
  const [turning, setTurning] = useState(false);
  const [ended, setEnded] = useState(false);
  const [rewarded, setRewarded] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const completed = useRef(false);

  const board = night.boards[round];
  const lastRound = night.boards.length - 1;
  const boardDone = solvedIds.length === 4;
  const won = boardDone && round === lastRound;
  const lost = mistakes >= MAX_MISTAKES;
  const frozen = lost || turning || boardDone;
  const steps = night.boards.length * 4;
  const lulled = round * 4 + solvedIds.length;

  function wordsOf(index: number): string[] {
    return shuffled(night.boards[index].groups.flatMap((group) => group.items));
  }

  useEffect(() => {
    if (completed.current) return;
    saveOwlResume({
      nightId: night.id,
      language: lang,
      round,
      order,
      selection,
      solvedGroupIds: solvedIds,
      mistakesUsed: mistakes,
      savedAt: Date.now(),
    });
    if (won) {
      completed.current = true;
      setRewarded(completeOwlResume(lang, night.id));
    }
  }, [lang, mistakes, night.id, order, round, selection, solvedIds, won]);

  useEffect(() => {
    if (!won) return;
    const timer = window.setTimeout(() => setEnded(true), REST_MS);
    return () => window.clearTimeout(timer);
  }, [won]);

  useEffect(() => {
    if (!flash) return;
    const timer = window.setTimeout(() => setFlash(null), FLASH_MS);
    return () => window.clearTimeout(timer);
  }, [flash]);

  // Also runs when a game was closed right before the turn and is reopened.
  useEffect(() => {
    if (!boardDone || won) return;
    const lift = window.setTimeout(() => {
      setTurning(true);
      feedback("tabReveal");
    }, REST_MS);
    const land = window.setTimeout(() => {
      setRound(round + 1);
      setSolvedIds([]);
      setSelection([]);
      setOrder(shuffled(night.boards[round + 1].groups.flatMap((group) => group.items)));
      setTurning(false);
      feedback("submit");
    }, REST_MS + HALF_TURN_MS);
    return () => {
      window.clearTimeout(lift);
      window.clearTimeout(land);
    };
  }, [boardDone, feedback, night.boards, round, won]);

  const isSolved = (word: string) => solvedGroupIndex(board, solvedIds, word) >= 0;

  const toggle = (word: string) => {
    if (frozen || isSolved(word)) return;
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
    const match = findMatchingPalimpsestGroup(selection, board);
    if (!match) {
      const near = isPalimpsestOneAway(selection, board);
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
    const settled = nextSolved.flatMap(
      (id) => board.groups.find((group) => group.id === id)?.items ?? [],
    );
    setOrder([...settled, ...order.filter((word) => !settled.includes(word))]);
    const over = nextSolved.length === 4 && round === lastRound;
    feedback(over ? "win" : "correct");
    // The night plays one tune; each board adds its voices to it.
    tune.play({
      parts: over ? PARTS.length : nextSolved.length,
      whole: over,
      eventKey: `owl:${fight}:${attempt}:${round}:${nextSolved.length}`,
    });
  };

  const retry = () => {
    setAttempt(attempt + 1);
    setRound(0);
    setMistakes(0);
    setSelection([]);
    setSolvedIds([]);
    setFlash(null);
    setOrder(wordsOf(0));
    feedback("tabReveal");
  };

  const message = lost
    ? s.owlWakes
    : round > 0 && solvedIds.length === 0
      ? mistakes > 0
        ? s.owlRemembers
        : s.owlNightGoesOn
      : "";

  return (
    <DialogShell
      onClose={onClose}
      titleId="owl-title"
      testId="owl-modal"
      closeOnBackdrop={false}
      surface="mat"
      panelClassName="relative max-w-lg p-3 text-center sm:p-5"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label={s.close}
        className="absolute right-2 top-2 z-10 grid h-11 w-11 place-items-center rounded-lg text-lg text-muted hover:bg-surfaceHi hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        data-testid="owl-close"
      >
        <span aria-hidden="true">×</span>
      </button>

      <div
        className="flex justify-center"
        role="img"
        aria-label={s.owlHealth(lulled, steps)}
        data-testid="owl-figure"
        data-steps={lulled}
      >
        <OwlFigure size={ended ? 210 : 136} sleep={lost ? 0 : lulled / steps} />
      </div>

      {ended ? (
        <div className="px-2 pb-2" data-testid="owl-completed-view">
          <h2 id="owl-title" className="fw-display text-xl font-bold text-text">
            {s.owlBeaten}
          </h2>
          <p className="mt-1 text-sm text-muted">{s.owlBeatenDetail}</p>
          {rewarded && (
            <>
              <div className="mt-2 flex items-center justify-center gap-3">
                <CompanionCrane
                  folds={foldsBefore + OWL_BOSS.folds}
                  from={foldsBefore}
                  size={104}
                />
                <span className="text-lg font-bold text-accent">
                  +{s.folds(OWL_BOSS.folds)}
                </span>
              </div>
              <div
                className="mt-3 flex items-center justify-center gap-3 text-sm text-text"
                data-testid="owl-gift"
              >
                <SeamMark state="ready" />
                {s.seamStays}
              </div>
            </>
          )}
          <Button className="mt-4 w-full" onClick={onClose}>
            {s.toDesk}
          </Button>
        </div>
      ) : (
        <>
          <h2 id="owl-title" className="sr-only">
            {s.owl}
          </h2>
          <BossBoard
            label={s.owl}
            layer={board}
            boardKey={String(round)}
            deal={round > 0}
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
            retryTestId="owl-retry-button"
            onToggle={toggle}
            onSubmit={submit}
            onClear={() => {
              setSelection([]);
              feedback("deselect");
            }}
            onShuffle={() => {
              setOrder([
                ...order.filter(isSolved),
                ...shuffled(order.filter((word) => !isSolved(word))),
              ]);
              feedback("deselect");
            }}
            onRetry={retry}
          />
        </>
      )}
    </DialogShell>
  );
}
