import { useEffect, useRef, useState } from "react";
import {
  findMatchingPalimpsestGroup,
  getPalimpsestPuzzle,
  isPalimpsestOneAway,
} from "../../puzzles/palimpsest";
import { useFeedback } from "../../feedback/useFeedback";
import {
  completePalimpsestResume,
  loadPalimpsestResume,
  savePalimpsestResume,
} from "../../game/state/appStore";
import { SOLVED_COLOR_CLASSES } from "../../game/solvedColors";
import { MAX_MISTAKES } from "../../game/types/game";
import { useProgressionStrings } from "../../i18n/progressionStrings";
import { useLang, useT } from "../../i18n/useLanguage";
import { loadArchivistProfile } from "../../progression/archivistProfile";
import { FOX_BOSS } from "../../progression/bosses";
import { Button } from "../Button";
import { Card } from "../Card";
import { DialogShell } from "../DialogShell";
import { Grid } from "../Grid";
import { MistakesDots } from "../MistakesDots";
import { EmberMark } from "./Ember";
import { CompanionCrane } from "./CompanionCrane";
import { FoxFigure } from "./FoxFigure";

interface Props {
  onClose: () => void;
}

type Stage = "obverse" | "obverse_done" | "reverse" | "completed";

const FOLDS_TO_SMOOTH = 8;
const FLASH_MS = 900;
/** The solved side rests for a moment before the fox turns the sheet. */
const REST_BEFORE_TURN_MS = 1300;
const HALF_TURN_MS = 320;

function shuffled<T>(items: readonly T[]): T[] {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

/**
 * Chapter one's boss. The fox is folded from the very sheet the words are on:
 * every group found smooths out one crease, and halfway through the fox turns
 * the sheet over, so the same sixteen words have to be read another way.
 */
export function FoxBoss({ onClose }: Props) {
  const lang = useLang();
  const t = useT();
  const s = useProgressionStrings();
  const feedback = useFeedback();
  const [puzzle] = useState(() => getPalimpsestPuzzle(lang));
  const [restored] = useState(() => loadPalimpsestResume(lang, puzzle.id));
  const [foldsBefore] = useState(() => loadArchivistProfile().xp);

  const [stage, setStage] = useState<Stage>(restored?.stage ?? "obverse");
  const [order, setOrder] = useState(() => restored?.order ?? shuffled(puzzle.allWords));
  const [selection, setSelection] = useState<string[]>(() => restored?.selection ?? []);
  const [solvedIds, setSolvedIds] = useState<string[]>(() => restored?.solvedGroupIds ?? []);
  const [mistakes, setMistakes] = useState(restored?.mistakesUsed ?? 0);
  const [flash, setFlash] = useState<"correct" | "wrong" | "one-away" | null>(null);
  const [turning, setTurning] = useState(false);
  const [ended, setEnded] = useState(false);
  const [rewarded, setRewarded] = useState(false);
  const completed = useRef(false);

  const layer = stage === "reverse" || stage === "completed" ? puzzle.reverse : puzzle.obverse;
  const lost = mistakes >= MAX_MISTAKES;
  const smoothed = (layer === puzzle.reverse ? 4 : 0) + solvedIds.length;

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

  const groupOf = (word: string) =>
    layer.groups.findIndex(
      (group) => solvedIds.includes(group.id) && group.items.includes(word),
    );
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
    if (nextSolved.length < 4) {
      feedback("correct");
    } else {
      feedback("win");
      setStage(stage === "obverse" ? "obverse_done" : "completed");
    }
  };

  const retry = () => {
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

  const message =
    flash === "one-away"
      ? t.game.oneAway
      : flash === "wrong"
        ? t.game.incorrectGroup
        : lost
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
        aria-label={s.foxHealth(smoothed, FOLDS_TO_SMOOTH)}
      >
        <FoxFigure size={ended ? 190 : 124} unfold={lost ? 0 : smoothed / FOLDS_TO_SMOOTH} />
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
          <div className="mb-2 flex min-h-6 flex-wrap justify-center gap-1.5">
            {solvedIds.map((id) => {
              const index = layer.groups.findIndex((group) => group.id === id);
              return (
                <span
                  key={id}
                  className={`rounded-md px-2 py-1 text-[11px] font-bold leading-none ${SOLVED_COLOR_CLASSES[index]}`}
                >
                  {layer.groups[index].label}
                </span>
              );
            })}
          </div>

          <div
            className="transition-transform ease-in motion-reduce:transition-none"
            style={{
              transitionDuration: `${HALF_TURN_MS}ms`,
              transform: turning ? "perspective(900px) rotateY(88deg)" : undefined,
            }}
          >
            <Grid label={s.fox} shake={flash === "wrong" || flash === "one-away"}>
              {order.map((word, index) => {
                const group = groupOf(word);
                const solved = group >= 0;
                return (
                  <Card
                    key={`${layer.name}:${word}`}
                    value={word}
                    state={solved ? "solved" : selection.includes(word) ? "selected" : "idle"}
                    solvedColorIndex={solved ? group : 0}
                    solvedIndex={index % 4}
                    dealIndex={layer.name === "reverse" ? index : undefined}
                    solvedAria={word}
                    disabled={solved || frozen}
                    onClick={() => toggle(word)}
                  />
                );
              })}
            </Grid>
          </div>

          <p
            className="flex min-h-9 items-center justify-center text-sm text-muted"
            role="status"
          >
            {message}
          </p>

          {lost ? (
            <Button className="w-full" onClick={retry} data-testid="palimpsest-retry-button">
              {s.foxRetry}
            </Button>
          ) : (
            <>
              <div className="mb-3 flex justify-center">
                <MistakesDots used={mistakes} oneAwayLast={flash === "one-away"} />
              </div>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="icon"
                  onClick={shuffleRest}
                  disabled={frozen}
                  aria-label={t.game.shuffle}
                >
                  <span aria-hidden="true">⇄</span>
                </Button>
                <Button
                  variant="secondary"
                  className="whitespace-nowrap !px-3 !text-sm"
                  onClick={() => {
                    setSelection([]);
                    feedback("deselect");
                  }}
                  disabled={frozen || selection.length === 0}
                >
                  {t.game.clear}
                </Button>
                <Button
                  className="flex-1"
                  onClick={submit}
                  disabled={frozen || selection.length !== 4}
                >
                  {t.game.submit}
                </Button>
              </div>
            </>
          )}
        </>
      )}
    </DialogShell>
  );
}
