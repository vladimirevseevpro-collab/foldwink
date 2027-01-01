import type { DailyRecord } from "../game/types/stats";
import { formatDuration } from "../game/engine/result";
import { DailyCountdown } from "./DailyCountdown";
import { useT } from "../i18n/useLanguage";

interface Props {
  record: DailyRecord;
  currentStreak?: number;
}

export function DailyCompleteCard({ record, currentStreak }: Props) {
  const t = useT();
  const isWin = record.result === "win";
  return (
    <div className="w-full max-w-[24rem] text-center text-sm text-text">
      <p className="tabular-nums">
        <strong>{isWin ? t.daily.solved : t.daily.missed}</strong>
        {" · "}
        {formatDuration(record.durationMs)} · {record.mistakesUsed}/4
        {typeof currentStreak === "number" && currentStreak > 0 && ` · ×${currentStreak}`}
      </p>
      <div className="mt-1 text-xs text-muted">
        <DailyCountdown />
      </div>
    </div>
  );
}
