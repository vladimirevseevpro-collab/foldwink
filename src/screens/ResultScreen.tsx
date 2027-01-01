import { useEffect, useRef, useState } from "react";
import { useGameStore } from "../game/state/appStore";
import { useT, useLang } from "../i18n/useLanguage";
import { localizeResultLabel } from "../i18n/resultLabels";
import { useTune } from "../audio/useSound";
import { useFeedback } from "../feedback/useFeedback";
import { Button } from "../components/Button";
import { ResultSummary } from "../components/ResultSummary";
import { ShareButton } from "../components/ShareButton";
import { DuelVerdictBanner } from "../components/DuelVerdictBanner";
import { formatDuelResponse } from "../game/engine/duelResponse";
import { DailyCountdown } from "../components/DailyCountdown";
import { TipJarLink } from "../components/TipJarLink";
import { SupporterUnlockCta } from "../components/SupporterUnlockCta";
import { SoundToggle } from "../components/SoundToggle";
import { SEALS } from "../progression/stamps";
import { loadArchivistProfile } from "../progression/archivistProfile";
import { buildShareString } from "../game/engine/share";
import { helpUsed } from "../game/engine/warmth";
import { useProgressionStrings } from "../i18n/progressionStrings";
import { gradeResult } from "../game/engine/grading";
import { mediumReadiness } from "../game/engine/readiness";
import { ENABLE_ARCHIVIST_LAYER } from "../game/config/features";
import { seedFromString } from "../game/engine/shuffle";
import { todayLocal } from "../utils/date";
import { isSupporter } from "../monetization/supporter";
import { loadDailyHistory } from "../stats/persistence";
import { derivePersonalMoment, mergeDailyHistory, addLocalDays } from "../stats/dailyRitual";
import { formatDuration, computePlayerArchetype } from "../game/engine/result";
import { bucketDuration, createChallengeUrl } from "../share/challengeLink";
import { newlyEarnedCollectionMilestone } from "../progression/milestones";
import { FoldsEarned } from "../components/progression/FoldsEarned";
import { PostageStamp } from "../components/passport/PostageStamp";
import { loadResearchState, recordBoardFeedback } from "../analytics/researchCohort";
import { trackEvent } from "../analytics/eventLog";

const INVITE = {
  en: "Your turn?",
  ru: "А у тебя получится?",
  de: "Schaffst du es auch?",
};

// Deterministic picker: same puzzle id → same copy every replay, so we
// rotate without introducing variable-reward feel. Empty array safe-guard.
function pickVariant(variants: readonly string[], seed: string): string {
  if (variants.length === 0) return "";
  const h = seedFromString(seed);
  return variants[h % variants.length];
}

export function ResultScreen() {
  const summary = useGameStore((s) => s.summary);
  const rewardReceipt = useGameStore((s) => s.rewardReceipt);
  const puzzle = useGameStore((s) => s.puzzle);
  const active = useGameStore((s) => s.active);
  const stats = useGameStore((s) => s.stats);
  const progress = useGameStore((s) => s.progress);
  const streakDelta = useGameStore((s) => s.streakDelta);
  const newBest = useGameStore((s) => s.newBest);
  const todayDailyRecord = useGameStore((s) => s.todayDailyRecord);
  const goToMenu = useGameStore((s) => s.goToMenu);
  const showStats = useGameStore((s) => s.showStats);
  const startNextSame = useGameStore((s) => s.startNextSame);
  const retryCurrent = useGameStore((s) => s.retryCurrent);
  const startMedium = useGameStore((s) => s.startMedium);
  const duel = useGameStore((s) => s.duel);
  const t = useT();
  const lang = useLang();
  const progression = useProgressionStrings();
  const feedback = useFeedback();
  const tune = useTune(puzzle?.id ?? "");
  // Leaving the result ends the music.
  useEffect(() => tune.quiet, [tune]);
  const focusRef = useRef<HTMLDivElement>(null);
  const [duelResponseSent, setDuelResponseSent] = useState(false);
  const [feedbackRecorded, setFeedbackRecorded] = useState<"yes" | "no" | null>(null);
  useEffect(() => {
    if (!active?.attemptId || !active.puzzleId) return;
    const prior = loadResearchState().feedback.find(
      (item) => item.boardId === active.puzzleId && item.attemptKey === active.attemptId,
    );
    if (prior) setFeedbackRecorded(prior.answer);
  }, [active?.attemptId, active?.puzzleId]);

  useEffect(() => {
    focusRef.current?.focus();
  }, []);

  const handleSendDuelResponse = async () => {
    if (!puzzle || !summary || !duel) return;
    const text = formatDuelResponse({
      puzzleId: puzzle.id,
      challengerMistakes: duel.challengerMistakes,
      challengerTimeSec: duel.challengerTimeSec,
      playerResult: summary.result,
      playerMistakes: summary.mistakesUsed,
      playerDurationMs: summary.durationMs,
      lang,
    });

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: lang === "ru" ? "Дуэль Foldwink" : "Foldwink Duel",
          text,
        });
        setDuelResponseSent(true);
        feedback("submit");
        setTimeout(() => setDuelResponseSent(false), 2400);
        return;
      } catch (error) {
        const cancelled =
          !!error &&
          typeof error === "object" &&
          ((error as { name?: unknown }).name === "AbortError" ||
            (typeof (error as { message?: unknown }).message === "string" &&
              /cancel|abort/i.test((error as { message: string }).message)));
        if (cancelled) return;
      }
    }

    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        setDuelResponseSent(true);
        feedback("submit");
        setTimeout(() => setDuelResponseSent(false), 2400);
      }
    } catch {
      /* ignore */
    }
  };

  // The terminal win/loss sound used to play from this screen's mount.
  // After v0.7's 600 ms board-hold (store.ts RESULT_HOLD_MS), it plays
  // from GameScreen the instant the board finalises so the cue lands on
  // the fully-painted grid, not here.

  if (!summary || !puzzle) {
    return (
      <div className="text-center text-muted p-8">
        {t.result.noResult}
        <div className="mt-4">
          <Button onClick={goToMenu}>{t.result.backToMenu}</Button>
        </div>
      </div>
    );
  }

  const isDaily = active?.mode === "daily";
  const isZen = active?.mode === "zen";
  const today = todayLocal();
  const isWin = summary.result === "win";
  const earnedMilestone =
    isWin && rewardReceipt?.awarded ? newlyEarnedCollectionMilestone(stats) : null;
  const grade = gradeResult(summary, puzzle, active);
  const shareText = buildShareString(summary, puzzle, {
    mode: isDaily ? "daily" : "standard",
    dayLabel: isDaily ? today : undefined,
    index: isDaily ? undefined : Math.max(1, progress.cursor),
    strings: t,
    grade,
  });
  const challengeUrl = active?.puzzleRef
    ? createChallengeUrl(
        active.puzzleRef,
        {
          result: summary.result,
          mistakesUsed: summary.mistakesUsed,
          winkUsed: helpUsed(active),
          durationBucket: bucketDuration(summary.durationMs),
        },
        typeof window === "undefined"
          ? ""
          : `${window.location.origin}${window.location.pathname}`,
      )
    : null;
  const officialChallengeUrl = challengeUrl?.ok ? challengeUrl.url : undefined;

  const mergedDailyHistory = mergeDailyHistory(loadDailyHistory(), todayDailyRecord);
  const dailyMoment = isDaily ? derivePersonalMoment(mergedDailyHistory, today) : null;

  const helpMarker = active?.winkedGroupId ?? active?.warmth?.from;
  const archetype = computePlayerArchetype(summary, puzzle.difficulty, helpMarker);

  const profile = ENABLE_ARCHIVIST_LAYER ? loadArchivistProfile() : null;
  const activeSeal = profile ? (SEALS.find((s) => s.id === profile.sealId) ?? SEALS[0]) : null;

  const cardOptions = {
    mode: (isDaily ? "daily" : "standard") as "daily" | "standard",
    title: puzzle.title,
    subtitle: puzzle.title,
    result: summary.result,
    mistakesUsed: summary.mistakesUsed,
    durationMs: summary.durationMs,
    difficulty: puzzle.difficulty,
    groupOrder: puzzle.groups.map((g) => g.id),
    solvedGroupIds: summary.solvedGroupIds,
    winkUsed: helpMarker !== undefined,
    winkAvailable: puzzle.difficulty === "medium",
    winkedGroupId: active?.winkedGroupId,
    difficultyLabel: t.difficulty[puzzle.difficulty],
    supporter: isSupporter(),
    archetype: localizeResultLabel(archetype.title, lang),
    sealId: activeSeal?.id,
    dateStr: isDaily ? today : todayLocal(),
    kintsugiRestored: Boolean(
      todayDailyRecord?.graceWaxUsed ||
      mergedDailyHistory[addLocalDays(today, -1)]?.graceWaxUsed,
    ),
    labels: {
      solved: t.resultSummary.solved,
      closeCall: t.resultSummary.outOfMistakes,
      time: t.resultSummary.time,
      mistakes: t.resultSummary.mistakes,
      winkUsed: active?.warmth ? progression.warmth : t.tabs.winkUsed,
      noWink: t.tabs.winkShort,
      supporter: t.monetization.badgeLabel,
      invite: INVITE[lang],
    },
  };

  // The streak-celebration card was redundant with the Streak value that
  // already appears in the stats strip at the top of the result. Its only
  // irreplaceable signal was the "new best" accent — we fold that into
  // the Grade caption instead so nothing is lost.
  const showNewBest = isWin && streakDelta > 0 && newBest && stats.bestStreak >= 3;

  return (
    <div
      ref={focusRef}
      className="max-w-md mx-auto relative"
      data-testid="result-screen"
      role="region"
      aria-labelledby="result-heading"
      tabIndex={-1}
    >
      {duel && (
        <div className="mb-3">
          <DuelVerdictBanner
            puzzleId={puzzle.id}
            challengerMistakes={duel.challengerMistakes}
            challengerTimeSec={duel.challengerTimeSec}
            playerResult={summary.result}
            playerMistakes={summary.mistakesUsed}
            playerDurationMs={summary.durationMs}
            lang={lang}
            challenge={duel.challenge}
          />
        </div>
      )}

      <ResultSummary
        summary={summary}
        puzzle={puzzle}
        currentStreak={isZen ? (stats.zenStreak ?? 0) : stats.currentStreak}
        winkedGroupId={helpMarker}
      />

      {rewardReceipt && profile && (
        <FoldsEarned receipt={rewardReceipt} profile={profile} isWin={isWin} />
      )}

      <div className="mt-3 flex flex-col gap-2" data-testid="result-cta-stack">
        {isDaily ? (
          <Button onClick={goToMenu}>{t.result.backToMenu}</Button>
        ) : (
          <>
            <Button onClick={startNextSame} data-testid="result-next-puzzle">
              {t.result.nextPuzzle}
            </Button>
            {!isWin && (
              <Button
                variant="secondary"
                onClick={retryCurrent}
                data-testid="result-retry-puzzle"
              >
                {t.result.retryPuzzle}
              </Button>
            )}
          </>
        )}
        {!isDaily &&
          isWin &&
          puzzle.difficulty === "easy" &&
          mediumReadiness(stats).unlocked && (
            <Button variant="secondary" onClick={startMedium} data-testid="result-try-medium">
              {t.result.tryMedium}
            </Button>
          )}
        <ShareButton text={shareText} card={cardOptions} challengeUrl={officialChallengeUrl} />
        {duel?.challenge.source === "legacy" && (
          <button
            type="button"
            onClick={handleSendDuelResponse}
            className="w-full py-2.5 px-4 rounded-xl border border-amber-400/70 bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-sm"
            data-testid="result-send-duel-response"
          >
            <span>{duelResponseSent ? t.duel.responseSent : t.duel.sendResponse}</span>
          </button>
        )}
      </div>

      {isDaily && (
        <div className="mt-3 text-center text-[11px] text-muted">
          <DailyCountdown />
        </div>
      )}

      <section className="fw-sheet mt-5 px-5 py-4 text-center" data-testid="result-note">
        {earnedMilestone && (
          <div
            className="mb-4 flex items-center justify-center gap-4 text-left"
            data-testid="result-collection-milestone"
          >
            <PostageStamp
              motif={earnedMilestone.id}
              color={earnedMilestone.color}
              value={String(earnedMilestone.threshold)}
              width={82}
              className="fw-stamp-fresh"
            />
            <div className="fw-display text-xl font-bold">{earnedMilestone.label[lang]}</div>
          </div>
        )}
        {isWin ? (
          <>
            <div className="fw-display text-2xl font-extrabold">
              {localizeResultLabel(grade.label, lang)}
            </div>
            {showNewBest && (
              <p className="mt-1 text-sm font-semibold text-accent">
                {t.result.newBest(stats.bestStreak)}
              </p>
            )}
            {/* Deterministic per puzzle id, so repeat sessions stay fresh
                without variable-ratio randomness. */}
            <p className="fw-hand mt-1 text-xl">
              {pickVariant(t.result.winAffirmations, puzzle.id)}
            </p>
          </>
        ) : (
          <>
            <div className="fw-display text-2xl font-extrabold">{t.result.closeOne}</div>
            <p className="fw-hand mt-1 text-xl">
              {pickVariant(t.result.missedVariants, puzzle.id)}{" "}
              {isDaily ? t.result.nextDaily : t.result.tryFresh}
            </p>
          </>
        )}
        {isDaily && dailyMoment && (
          <div
            className="mt-3 border-t border-line pt-3 text-sm"
            data-testid="daily-personal-moment"
          >
            {dailyMoment.kind === "first-daily" && t.daily.momentFirst}
            {dailyMoment.kind === "fastest-win" &&
              t.daily.momentFastest(formatDuration(dailyMoment.record.durationMs))}
            {dailyMoment.kind === "flawless-win" && t.daily.momentFlawless}
            {dailyMoment.kind === "today-logged" && t.daily.momentLogged}
            {dailyMoment.kind === "fastest-win" && dailyMoment.comparedTo && (
              <div className="mt-1 text-xs text-muted">
                {t.daily.momentFastestCompared(
                  formatDuration(dailyMoment.comparedTo.durationMs),
                  dailyMoment.comparedTo.date,
                )}
              </div>
            )}
            <div className="mt-1 text-xs text-muted">
              {t.daily.recentSummary(dailyMoment.recent.solved, dailyMoment.recent.recorded)}
            </div>
          </div>
        )}
        <div
          className="mt-3 border-t border-line pt-2 text-xs text-muted"
          data-testid="board-feedback"
        >
          <div className="flex flex-wrap items-center justify-center gap-x-2">
            <span>
              {lang === "ru"
                ? "Какая-то связь показалась неочевидной?"
                : lang === "de"
                  ? "War eine Verbindung unklar?"
                  : "Was a connection unclear?"}
            </span>
            <span className="flex">
              {(["yes", "no"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  disabled={feedbackRecorded !== null}
                  onClick={() => {
                    if (feedbackRecorded) return;
                    const result = recordBoardFeedback(
                      value,
                      active?.puzzleId,
                      active?.puzzleRef?.contentVersion,
                      active?.attemptId,
                    );
                    if (result.recorded) {
                      trackEvent({
                        name: "board_feedback_recorded",
                        props: {
                          surface: "result",
                          lang,
                          outcome: value === "yes" ? "accepted" : "dismissed",
                        },
                      });
                    }
                    setFeedbackRecorded(value);
                  }}
                  aria-pressed={feedbackRecorded === value}
                  className={`min-h-11 min-w-11 px-2 font-bold underline-offset-4 ${feedbackRecorded === value ? "text-accent underline" : "text-text hover:underline"}`}
                  data-testid={`board-feedback-${value}`}
                >
                  {value === "yes"
                    ? lang === "ru"
                      ? "Да"
                      : lang === "de"
                        ? "Ja"
                        : "Yes"
                    : lang === "ru"
                      ? "Нет"
                      : lang === "de"
                        ? "Nein"
                        : "No"}
                </button>
              ))}
            </span>
          </div>
          {feedbackRecorded && (
            <p className="mt-2 text-[11px] text-muted" role="status">
              {lang === "ru"
                ? "Сохранено только на этом устройстве и попадёт в отчёт лишь при добровольном экспорте."
                : lang === "de"
                  ? "Nur auf diesem Gerät gespeichert und erst bei einem freiwilligen Export geteilt."
                  : "Saved only on this device and shared only through a voluntary export."}
            </p>
          )}
        </div>
      </section>

      <div className="mt-3 flex flex-col gap-2" data-testid="result-secondary-actions">
        <Button variant="secondary" onClick={showStats}>
          {t.result.showStats}
        </Button>
        {!isDaily && (
          <Button variant="ghost" onClick={goToMenu}>
            {t.result.backToMenu}
          </Button>
        )}
      </div>

      {/* Monetization rail — only renders if configured. Tip jar is the
          low-friction default; the supporter CTA appears once per
          finished-game session for non-supporters. Both are hidden
          entirely on a fresh deploy (no Ko-fi handle, no checkout URL),
          so there is no clutter until the dev opts in. */}
      {isWin && <TipJarLink />}
      {isWin && <SupporterUnlockCta context="result" />}

      <div className="mt-4 flex items-center justify-center">
        <SoundToggle />
      </div>
    </div>
  );
}
