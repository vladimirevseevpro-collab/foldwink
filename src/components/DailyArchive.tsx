import { formatDuration } from "../game/engine/result";
import { useLang, useT } from "../i18n/useLanguage";
import { loadDailyHistory, type DailyHistory } from "../stats/persistence";
import { listDailyRecords } from "../stats/dailyRitual";

interface Props {
  history?: DailyHistory;
}

export function DailyArchive({ history }: Props) {
  const t = useT();
  const day = new Intl.DateTimeFormat(useLang(), { day: "numeric", month: "short" });
  const entries = listDailyRecords(history ?? loadDailyHistory())
    .slice()
    .reverse()
    .slice(0, 30);

  if (entries.length === 0) return null;

  return (
    <div className="fw-sheet mt-5 px-5 py-2">
      {entries.map((record) => {
        const isWin = record.result === "win";
        return (
          <div
            key={record.date}
            className="fw-ledger-row justify-between text-sm last:border-0"
            data-testid={`daily-archive-row-${record.date}`}
            data-result={record.result}
          >
            <div className="flex items-center gap-2">
              <time dateTime={record.date} className="min-w-14 tabular-nums text-muted">
                {day.format(new Date(`${record.date}T12:00:00`))}
              </time>
              <span className={`font-semibold ${isWin ? "text-accent" : "text-muted"}`}>
                {isWin ? t.daily.solvedShort : t.daily.failedShort}
              </span>
            </div>
            <div className="flex items-center gap-3 tabular-nums text-muted">
              <span>{record.mistakesUsed}/4</span>
              <span>{formatDuration(record.durationMs)}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
