import { MAX_MISTAKES } from "../game/types/game";
import { useT } from "../i18n/useLanguage";

interface Props {
  used: number;
  /** When true, the most recently consumed dot is tinted amber (not red).
   *  Consumed in parent (`GameScreen`) while `flash === "one-away"` so the
   *  player ties "this cost a mistake but you were close" to the same
   *  visual field as the mistakes strip. Pure CSS, ~900 ms lifetime,
   *  settles to red when the flash clears. */
  oneAwayLast?: boolean;
  /** A mistake mended with gold: still seen, no longer counted. */
  mended?: boolean;
}

export function MistakesDots({ used, oneAwayLast = false, mended = false }: Props) {
  const t = useT();
  const dots = Array.from({ length: MAX_MISTAKES });
  const lastConsumedIdx = used - 1;
  return (
    <div
      className="flex items-center gap-1.5"
      role="status"
      aria-live="polite"
      aria-label={t.game.mistakesAria(used, MAX_MISTAKES)}
    >
      <span className="text-xs uppercase text-muted mr-1">{t.game.mistakesLabel}</span>
      {mended && (
        <span
          className="h-3 w-3 rounded-full border border-[#f2cf7a] bg-[linear-gradient(115deg,#8a4a3c_38%,#f5cf6d_40%_58%,#8a4a3c_60%)] shadow-[0_0_8px_rgba(240,180,70,0.6)]"
          data-testid="mended-mistake"
        />
      )}
      {dots.map((_, i) => {
        const consumed = i < used;
        const amber = consumed && oneAwayLast && i === lastConsumedIdx;
        const isLatest = i === lastConsumedIdx;
        const isLastRemaining = used === 3 && i === 3;
        return (
          <span
            key={i}
            className={`w-3 h-3 rounded-full transition-all duration-300 ${
              consumed
                ? amber
                  ? `bg-warning shadow-[0_0_8px_rgba(231,185,90,0.6)] ${isLatest ? "fw-dot-pop" : ""}`
                  : `bg-danger shadow-[0_0_8px_rgba(200,70,53,0.7)] ${isLatest ? "fw-dot-pop" : ""}`
                : isLastRemaining
                  ? "bg-surfaceHi border border-danger/80 shadow-[0_0_6px_rgba(200,70,53,0.5)] animate-pulse"
                  : "bg-transparent border-[1.5px] border-muted shadow-[inset_0_1px_0_rgba(255,255,255,0.15),0_1px_0_rgba(0,0,0,0.5)]"
            }`}
          />
        );
      })}
    </div>
  );
}
