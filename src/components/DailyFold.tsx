import type { Lang } from "../i18n/strings";
import type { Strings } from "../i18n/strings";
import { useLang, useT } from "../i18n/useLanguage";
import { todayLocal } from "../utils/date";
import { deriveSevenDayFold } from "../stats/dailyRitual";
import type { DailyHistory } from "../stats/persistence";

interface Props {
  history: DailyHistory;
  today?: string;
  className?: string;
}

function formatWeekday(lang: Lang, date: string): string {
  return new Intl.DateTimeFormat(lang, { weekday: "short" })
    .format(new Date(`${date}T12:00:00`))
    .slice(0, 2)
    .toUpperCase();
}

function formatDayNumber(lang: Lang, date: string): string {
  return new Intl.DateTimeFormat(lang, { day: "numeric" }).format(new Date(`${date}T12:00:00`));
}

import type { DailyCellState } from "../stats/dailyRitual";

function stateAria(strings: Strings, state: DailyCellState): string {
  if (state === "won") return strings.daily.foldSolved;
  if (state === "restored" || state === "cracked") {
    return strings.daily.foldRestored ?? strings.daily.foldCracked;
  }
  if (state === "lost") return strings.daily.foldMissed;
  return strings.daily.foldEmpty;
}

export function DailyFold({ history, today = todayLocal(), className = "" }: Props) {
  const t = useT();
  const lang = useLang();
  const cells = deriveSevenDayFold(history, today);

  return (
    <div
      className={`fw-week ${className}`}
      data-testid="daily-fold"
      role="list"
      aria-label={t.daily.label}
    >
      {cells.map((cell) => {
        const weekday = formatWeekday(lang, cell.date);
        const day = formatDayNumber(lang, cell.date);
        return (
          <div
            key={cell.date}
            className="fw-day"
            data-testid={`daily-fold-cell-${cell.date}`}
            data-state={cell.state}
            data-today={cell.isToday ? "true" : "false"}
            role="listitem"
            aria-label={`${weekday} ${day}. ${stateAria(t, cell.state)}${
              cell.isToday ? `. ${t.daily.todayMarker}` : ""
            }`}
          >
            <span className="fw-day-name">{weekday}</span>
            <span className="fw-day-number fw-display">{day}</span>
            {(cell.state === "restored" || cell.state === "cracked") && (
              <svg className="fw-day-gold" viewBox="0 0 32 40" fill="none" aria-hidden="true">
                <path d="M2 4Q14 18 17 22T30 38M17 22Q23 17 29 14" />
              </svg>
            )}
          </div>
        );
      })}
    </div>
  );
}
