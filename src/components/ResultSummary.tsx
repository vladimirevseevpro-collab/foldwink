import type { Puzzle } from "../game/types/puzzle";
import type { ResultSummary as ResultSummaryModel } from "../game/engine/result";
import { formatDuration, computePlayerArchetype } from "../game/engine/result";
import {
  colorIndexForGroup,
  solvedClassForGroup,
  solvedDepthClassForGroup,
} from "../game/solvedColors";
import { FigureParade } from "./FigureParade";
import { VictoryConfetti } from "./VictoryConfetti";
import { useLang, useT } from "../i18n/useLanguage";
import { localizeResultLabel } from "../i18n/resultLabels";

interface Props {
  summary: ResultSummaryModel;
  puzzle: Puzzle;
  currentStreak: number;
  /** Same input as the share card so the badge and the card agree. */
  winkedGroupId?: string | null;
}

export function ResultSummary({ summary, puzzle, currentStreak, winkedGroupId }: Props) {
  const t = useT();
  const lang = useLang();
  const isWin = summary.result === "win";
  const headline = isWin ? t.resultSummary.solved : t.resultSummary.outOfMistakes;
  const archetype = computePlayerArchetype(summary, puzzle.difficulty, winkedGroupId);

  return (
    <>
      {/* Outside the animated card: its transform would trap the fixed canvas. */}
      {isWin && <VictoryConfetti />}
      <div className="relative z-10 space-y-3 fw-result-pop">
        <div className="relative z-10 text-center">
          {isWin && <FigureParade puzzle={puzzle} />}
          <div className={`fw-kicker mb-1.5 ${isWin ? "text-accent" : "text-muted"}`}>
            {isWin ? t.resultSummary.cleared : t.resultSummary.closeCall}
          </div>
          <h1 id="result-heading" className="fw-screen-title fw-result-title">
            {headline}
          </h1>
          <div className="mt-2 flex justify-center">
            <span className="fw-hand fw-hand-light text-2xl">
              {localizeResultLabel(archetype.title, lang)}
            </span>
          </div>
        </div>

        <dl className="fw-tally">
          {[
            [t.resultSummary.time, formatDuration(summary.durationMs)],
            [t.resultSummary.mistakes, `${summary.mistakesUsed}/4`],
            [t.resultSummary.streak, String(currentStreak)],
          ].map(([label, value]) => (
            <div key={label}>
              <dd className="fw-display">{value}</dd>
              <dt>{label}</dt>
            </div>
          ))}
        </dl>

        <div className="relative z-10 space-y-1.5">
          {puzzle.groups.map((g, i) => (
            <div
              key={g.id}
              style={{ animationDelay: `${120 + i * 90}ms` }}
              className={`fw-solved-strip fw-washi-${colorIndexForGroup(puzzle, g.id) + 1} rounded-lg px-4 py-2 ${solvedClassForGroup(puzzle, g.id)} ${solvedDepthClassForGroup(puzzle, g.id)}`}
            >
              <div className="text-[11px] uppercase font-bold opacity-80">{g.label}</div>
              <div className="font-semibold mt-0.5 text-sm">{g.items.join(" · ")}</div>
              {g.note && (
                <p className="mt-1 text-[13px] leading-snug" data-testid="result-group-note">
                  {g.note}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
