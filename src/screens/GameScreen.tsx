import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { puzzleTier } from "../puzzles/champion";
import { useGameStore } from "../game/state/appStore";
import { Header } from "../components/Header";
import { Grid } from "../components/Grid";
import { Card } from "../components/Card";
import { Button } from "../components/Button";
import { MistakesDots } from "../components/MistakesDots";
import { FoldwinkTabs } from "../components/FoldwinkTabs";
import { OrigamiFoldLockRow } from "../components/OrigamiFoldLockRow";
import { motifForGroup, type Motif } from "../figures/motifs";
import { FoldCrane } from "../components/FoldCrane";
import { OrigamiConfetti } from "../components/OrigamiConfetti";
import { SELECTION_SIZE } from "../game/types/game";
import { friendSide } from "../game/engine/duel";
import { canSubmit } from "../game/engine/submit";
import { colorIndexForGroup } from "../game/solvedColors";
import { useFeedback } from "../feedback/useFeedback";
import { useTune } from "../audio/useSound";
import { PARTS } from "../audio/melody";
import { GameTimer } from "../components/GameTimer";
import { useLang, useT } from "../i18n/useLanguage";
import { FoldwinkIcon } from "../components/FoldwinkIcon";
import { canMend } from "../game/engine/seam";
import { helpUsed, abilityAllowed } from "../game/engine/warmth";
import { useProgressionStrings } from "../i18n/progressionStrings";
import { loadArchivistProfile } from "../progression/archivistProfile";
import { FOX_BOSS, isBossDefeated, OWL_BOSS } from "../progression/bosses";

// Only players who beat the Fox need it, so it stays out of the first load.
const EmberButton = lazy(() =>
  import("../components/progression/Ember").then((module) => ({
    default: module.EmberButton,
  })),
);

const SeamButton = lazy(() =>
  import("../components/progression/Seam").then((module) => ({
    default: module.SeamButton,
  })),
);

export function GameScreen() {
  const active = useGameStore((s) => s.active);
  const puzzle = useGameStore((s) => s.puzzle);
  const flash = useGameStore((s) => s.flash);
  const toggleSelection = useGameStore((s) => s.toggleSelection);
  const clearSelection = useGameStore((s) => s.clearSelection);
  const reshuffleActive = useGameStore((s) => s.reshuffleActive);
  const submit = useGameStore((s) => s.submit);
  const goToMenu = useGameStore((s) => s.goToMenu);
  const clearFlash = useGameStore((s) => s.clearFlash);
  const duel = useGameStore((s) => s.duel);
  // Kept for the whole game: the last move already counts it.
  const [firstGame] = useState(() => useGameStore.getState().stats.gamesPlayed === 0);
  const winkTab = useGameStore((s) => s.winkTab);
  const warmWord = useGameStore((s) => s.warmWord);
  const [ownsWarmth] = useState(() => isBossDefeated(loadArchivistProfile(), FOX_BOSS));
  const mendLastMistake = useGameStore((s) => s.mendLastMistake);
  const [ownsSeam] = useState(() => isBossDefeated(loadArchivistProfile(), OWL_BOSS));
  const [emberArmed, setEmberArmed] = useState(false);
  const progression = useProgressionStrings();
  const feedback = useFeedback();
  const t = useT();
  const lang = useLang();
  const prevSolvedCount = useRef(0);
  const prevWinkedId = useRef<string | null>(null);
  const [quitArmed, setQuitArmed] = useState(false);
  const [shuffleSpinCount, setShuffleSpinCount] = useState(0);
  const quitArmTimer = useRef<number | null>(null);

  const [confettiTrigger, setConfettiTrigger] = useState(0);
  const [latestMotif, setLatestMotif] = useState<Motif>("crane");
  const [latestSolvedColor, setLatestSolvedColor] = useState(0);
  const [newlySolvedGroupId, setNewlySolvedGroupId] = useState<string | null>(null);
  const attemptFeedbackKey =
    active?.attemptId ?? `${active?.puzzleId ?? "none"}:${active?.startedAt ?? 0}`;

  const tune = useTune(puzzle?.id ?? "");
  useEffect(() => tune.quiet(), [tune, attemptFeedbackKey]);

  useEffect(() => {
    return () => {
      if (quitArmTimer.current !== null) {
        window.clearTimeout(quitArmTimer.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!active || active.result) return;
    const handler = (e: KeyboardEvent): void => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea") return;
      // Native controls own Enter. Letting the window shortcut also fire
      // would submit the selected quartet before Clear/Shuffle performs
      // its own action.
      if (target?.closest("button, a, select, [role='button']")) return;
      if (e.key === "Enter") {
        if (canSubmit(active.selection)) {
          e.preventDefault();
          feedback("submit");
          submit();
        }
      } else if (e.key === "Escape") {
        if (active.selection.length > 0) {
          e.preventDefault();
          clearSelection();
        } else if (quitArmed) {
          e.preventDefault();
          if (quitArmTimer.current !== null) window.clearTimeout(quitArmTimer.current);
          setQuitArmed(false);
        }
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [active, submit, clearSelection, feedback, quitArmed]);

  const handleQuit = (): void => {
    if (!quitArmed) {
      setQuitArmed(true);
      if (quitArmTimer.current !== null) window.clearTimeout(quitArmTimer.current);
      quitArmTimer.current = window.setTimeout(() => setQuitArmed(false), 3000);
      return;
    }
    if (quitArmTimer.current !== null) window.clearTimeout(quitArmTimer.current);
    goToMenu();
  };

  useEffect(() => {
    if (!flash) return;
    // On a terminal submit the store now holds the board for ~520 ms
    // before flipping to ResultScreen. During that hold both `flash` and
    // `active.result` are set. The win/loss cue below supersedes the
    // generic correct/wrong flash cue, so skip it here to avoid double-
    // playing sound + haptics in the same 520 ms window.
    const terminal = active?.result != null;
    if (flash === "correct" && !terminal) {
      const solvedCount = active?.solvedGroupIds.length ?? 1;
      const pitchRatios = [1.0, 1.25, 1.5, 2.0];
      const rate =
        pitchRatios[Math.min(Math.max(0, solvedCount - 1), pitchRatios.length - 1)] ?? 1.0;
      feedback("correct", {
        playbackRate: rate,
        eventKey: `${attemptFeedbackKey}:revision:${active?.revision ?? 0}:correct`,
      });
      feedback("fold", {
        eventKey: `${attemptFeedbackKey}:revision:${active?.revision ?? 0}:fold`,
      });
      tune.play({
        parts: solvedCount,
        whole: false,
        eventKey: `${attemptFeedbackKey}:tune:${solvedCount}`,
      });
    }
    if (flash === "one-away" && !terminal) {
      feedback("oneAway", {
        eventKey: `${attemptFeedbackKey}:revision:${active?.revision ?? 0}:one-away`,
      });
    } else if (flash === "incorrect" && !terminal) {
      feedback("wrong", {
        eventKey: `${attemptFeedbackKey}:revision:${active?.revision ?? 0}:wrong`,
      });
    }
    const id = setTimeout(
      () => clearFlash(),
      flash === "one-away" || flash === "repeat" ? 1400 : 450,
    );
    return () => clearTimeout(id);
  }, [flash, active, attemptFeedbackKey, clearFlash, feedback, tune]);

  // Terminal cue — the store now holds the board visible for ~520 ms
  // after a win/loss before flipping to ResultScreen (see RESULT_HOLD_MS
  // in store.ts). Play the win/loss sound at the moment the board
  // finalises so the climax lands on the grid the player was looking at,
  // not on the Result panel.
  const terminalResultPlayed = useRef<string | null>(null);
  useEffect(() => {
    if (!active || !active.result) {
      terminalResultPlayed.current = null;
      return;
    }
    const key = `${active.puzzleId}:${active.result}`;
    if (terminalResultPlayed.current === key) return;
    terminalResultPlayed.current = key;
    feedback(active.result === "win" ? "win" : "loss", {
      eventKey: `${attemptFeedbackKey}:terminal:${active.result}`,
    });
    if (active.result === "win") {
      tune.play({
        parts: PARTS.length,
        whole: true,
        eventKey: `${attemptFeedbackKey}:tune:whole`,
      });
    }
  }, [active, attemptFeedbackKey, feedback, tune]);

  useEffect(() => {
    if (!active || !puzzle) {
      prevSolvedCount.current = 0;
      prevWinkedId.current = null;
      return;
    }
    if (active.solvedGroupIds.length > prevSolvedCount.current) {
      const latestId = active.solvedGroupIds[active.solvedGroupIds.length - 1];
      if (latestId) {
        setNewlySolvedGroupId(latestId);
        setLatestSolvedColor(colorIndexForGroup(puzzle, latestId));
        const group = puzzle.groups.find(({ id }) => id === latestId);
        if (group) setLatestMotif(motifForGroup(group));
        setConfettiTrigger((prev) => prev + 1);
      }
    }
    prevSolvedCount.current = active.solvedGroupIds.length;
    if (active.winkedGroupId && active.winkedGroupId !== prevWinkedId.current) {
      feedback("wink", { eventKey: `${attemptFeedbackKey}:wink:${active.winkedGroupId}` });
    }
    prevWinkedId.current = active.winkedGroupId;
  }, [active, puzzle, attemptFeedbackKey, feedback]);

  if (!active || !puzzle) {
    return (
      <div className="text-center text-muted p-8">
        {t.game.noActiveGame}
        <div className="mt-4">
          <Button onClick={goToMenu}>{t.game.backToMenu}</Button>
        </div>
      </div>
    );
  }

  const solvedItems = new Set<string>();
  const groupColorByItem = new Map<string, number>();
  puzzle.groups.forEach((g) => {
    if (active.solvedGroupIds.includes(g.id)) {
      for (const it of g.items) {
        solvedItems.add(it);
        groupColorByItem.set(it, colorIndexForGroup(puzzle, g.id));
      }
    }
  });

  const selectedSet = new Set(active.selection);
  const emberState =
    !ownsWarmth || !abilityAllowed(active, puzzle)
      ? null
      : helpUsed(active) || active.result
        ? "spent"
        : emberArmed
          ? "armed"
          : "ready";

  const seamState =
    !ownsSeam || !abilityAllowed(active, puzzle)
      ? null
      : helpUsed(active) || active.result
        ? "spent"
        : canMend(active, puzzle)
          ? "ready"
          : "resting";

  const handleToggle = (value: string): void => {
    if (active.result) return;
    if (solvedItems.has(value)) return;
    if (emberArmed) {
      setEmberArmed(false);
      feedback("ember");
      warmWord(value);
      return;
    }
    const already = selectedSet.has(value);
    if (!already && active.selection.length >= SELECTION_SIZE) return;

    // Tiny playback variance keeps repeated paper taps from sounding cloned.
    const basePitch = already ? 0.94 : ([1.0, 1.05, 1.1, 1.15][active.selection.length] ?? 1.0);
    feedback(already ? "deselect" : "select", {
      playbackRate: basePitch * (0.98 + Math.random() * 0.04),
    });
    if (!already) tune.pluck(active.selection.length);
    toggleSelection(value);
  };

  const handleShuffle = (): void => {
    feedback("shuffle");
    setShuffleSpinCount((count) => count + 1);
    reshuffleActive();
  };

  const handleClear = (): void => {
    feedback("deselect");
    clearSelection();
  };

  const handleSubmit = (): void => {
    if (!canSubmit(active.selection)) return;
    feedback("submit");
    submit();
  };

  const isDuel = active.context === "duel";
  const friend = friendSide(duel);
  const duelLine = friend
    ? progression.duelTease(friend.result === "win" ? friend.mistakesUsed : null)
    : progression.duel;
  const untouched =
    active.solvedGroupIds.length === 0 && active.mistakesUsed === 0 && !active.result;

  const modeLabel =
    active.mode === "daily"
      ? t.mode.daily
      : active.mode === "zen"
        ? lang === "ru"
          ? "СЕРИЯ ДЗЕН"
          : lang === "de"
            ? "ZEN-SERIE"
            : "ZEN STREAK"
        : t.mode.standard;
  // The very first game shows its title and the cards, a duel what the friend did.
  const subtitle = isDuel
    ? duelLine
    : active.context === "onboarding" && firstGame
      ? undefined
      : `${t.difficulty[puzzleTier(puzzle)].toUpperCase()} · ${modeLabel}` +
        (active.mode === "daily" && !active.countsToStats ? ` · ${t.mode.replay}` : "");

  const flashRingClass =
    flash === "correct"
      ? "ring-2 ring-solved2"
      : flash === "incorrect"
        ? "ring-2 ring-danger"
        : flash === "one-away"
          ? "ring-2 ring-[#e0b25e]"
          : flash === "repeat"
            ? "ring-2 ring-accent/50"
            : "";

  return (
    <>
      {flash === "one-away" && !active.result && (
        <div
          className="pointer-events-none fixed inset-0 z-[100] animate-pulse bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-transparent via-transparent to-danger/15"
          aria-hidden="true"
        />
      )}
      <div>
        <div className="sticky top-0 z-40 -mx-3 sm:-mx-5 mb-2 fw-topbar px-3 sm:px-5 fw-safe-pt">
          <button
            type="button"
            data-testid="game-back-sticky"
            aria-label={quitArmed ? t.game.quitConfirm : t.game.quitToMenu}
            onClick={handleQuit}
            className={`-ml-2 inline-flex min-h-11 min-w-11 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              quitArmed ? "text-danger" : "text-muted hover:bg-surfaceHi hover:text-text"
            }`}
          >
            <FoldwinkIcon name="back" size={16} />
            {quitArmed ? t.game.quitConfirm : t.game.quitToMenu}
          </button>
        </div>
        <Header
          title={puzzle.title}
          subtitle={subtitle}
          right={
            <div className="flex items-center gap-3">
              <GameTimer
                startedAt={active.startedAt}
                endedAt={active.endedAt}
                elapsedActiveMs={active.elapsedActiveMs}
                ariaLabel={t.game.elapsedAria}
              />
              <MistakesDots
                used={active.mistakesUsed}
                oneAwayLast={flash === "one-away"}
                mended={active.seam}
              />
            </div>
          }
        />
        <FoldwinkTabs
          puzzle={puzzle}
          solvedGroupIds={active.solvedGroupIds}
          winkedGroupId={active.winkedGroupId}
          onWink={winkTab}
          gameEnded={!!active.result}
          moveSpent={Boolean(active.warmth || active.seam)}
          quiet={isDuel && firstGame}
        />
        <div className="relative">
          <FoldCrane
            selection={active.selection}
            triggerKey={confettiTrigger}
            colorIndex={latestSolvedColor}
            motif={latestMotif}
          />
          <OrigamiConfetti triggerKey={confettiTrigger} colorIndex={latestSolvedColor} />
          <Grid
            label={t.game.gridAria}
            shake={flash === "incorrect" || flash === "one-away"}
            flashClass={flashRingClass}
          >
            {/* Solved groups displayed as compact origami fold-lock horizontal category bars */}
            {active.solvedGroupIds.map((gId) => {
              const g = puzzle.groups.find((x) => x.id === gId);
              if (!g) return null;
              return (
                <OrigamiFoldLockRow
                  key={g.id}
                  group={g}
                  colorIndex={colorIndexForGroup(puzzle, g.id)}
                  isNew={g.id === newlySolvedGroupId}
                />
              );
            })}

            {/* Active unsolved cards */}
            {active.order
              .filter((val) => !solvedItems.has(val))
              .map((value, index) => {
                const isSelected = selectedSet.has(value);
                const state = isSelected ? "selected" : "idle";
                return (
                  <Card
                    key={value}
                    value={value}
                    state={state}
                    dealIndex={index}
                    isWobbling={flash === "one-away" && isSelected}
                    wobblePhase={active.selection.indexOf(value)}
                    isWarm={active.warmth?.from === value || active.warmth?.to === value}
                    disabled={!!active.result}
                    onClick={() => handleToggle(value)}
                  />
                );
              })}
          </Grid>
        </div>

        <div
          className="fw-game-status mt-2 h-5 flex items-center justify-center text-[11px] uppercase tracking-[0.14em]"
          role="status"
          aria-live="polite"
        >
          {flash === "one-away" && (
            <span className="text-[#e0b25e] font-semibold">✦ {t.game.oneAway}</span>
          )}
          {emberArmed && !flash && (
            <span className="font-semibold text-[#e0b25e]">{progression.touchWord}</span>
          )}
          {isDuel && firstGame && untouched && !flash && (
            <span
              className="text-center text-[13px] normal-case tracking-normal text-text"
              data-testid="duel-rule"
            >
              {progression.duelRule}
            </span>
          )}
          {flash === "repeat" && (
            <span className="text-accent font-semibold">{t.game.alreadyTried}</span>
          )}
        </div>
        <div className="fw-game-controls mt-3 flex flex-wrap items-center justify-between gap-3 max-w-md mx-auto max-[479px]:rounded-xl max-[479px]:bg-bg/65 max-[479px]:p-2 max-[479px]:backdrop-blur-sm">
          <div className="flex items-center gap-2 max-[479px]:w-full" aria-live="polite">
            <div
              className="flex gap-1"
              role="img"
              aria-label={t.game.selectedAria(active.selection.length, SELECTION_SIZE)}
            >
              {Array.from({ length: SELECTION_SIZE }).map((_, i) => (
                <span
                  key={i}
                  className={`inline-block w-2 h-2 rounded-full ${
                    i < active.selection.length ? "bg-accent" : "bg-line"
                  }`}
                />
              ))}
            </div>
            <span className="text-sm font-semibold text-text tabular-nums">
              {active.selection.length}/{SELECTION_SIZE}
            </span>
            {(emberState || seamState) && (
              <div className="ml-auto flex gap-1">
                <Suspense fallback={<span className="block h-11 w-11" />}>
                  {seamState && (
                    <SeamButton
                      state={seamState}
                      onMend={() => {
                        setEmberArmed(false);
                        feedback("seam");
                        mendLastMistake();
                      }}
                    />
                  )}
                  {emberState && (
                    <EmberButton
                      state={emberState}
                      onToggle={() => {
                        feedback(emberArmed ? "deselect" : "tabReveal");
                        setEmberArmed(!emberArmed);
                      }}
                    />
                  )}
                </Suspense>
              </div>
            )}
          </div>
          <div className="flex min-w-0 gap-2 max-[479px]:w-full">
            <Button
              variant="ghost"
              size="icon"
              onClick={handleShuffle}
              aria-label={t.game.shuffle}
            >
              <FoldwinkIcon
                key={shuffleSpinCount}
                name="shuffle"
                size={19}
                className={shuffleSpinCount > 0 ? "fw-spin" : ""}
              />
            </Button>
            <Button
              variant="secondary"
              className="max-[479px]:min-w-0 max-[479px]:flex-1 max-[479px]:px-1.5 max-[479px]:text-sm"
              onClick={handleClear}
              disabled={active.selection.length === 0}
            >
              <FoldwinkIcon name="clear" size={16} className="mr-1.5 max-[479px]:hidden" />
              {t.game.clear}
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={!canSubmit(active.selection)}
              className={
                canSubmit(active.selection)
                  ? "max-[479px]:min-w-0 max-[479px]:flex-1 max-[479px]:px-1.5 max-[479px]:text-sm ring-2 ring-accent/40"
                  : "max-[479px]:min-w-0 max-[479px]:flex-1 max-[479px]:px-1.5 max-[479px]:text-sm"
              }
            >
              {t.game.submit}
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
