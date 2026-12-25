import { useGameStore } from "../game/state/appStore";
import { Button } from "../components/Button";
import { DailyArchive } from "../components/DailyArchive";
import { DailyFold } from "../components/DailyFold";
import { SupporterBadge } from "../components/SupporterBadge";
import { useT } from "../i18n/useLanguage";
import { loadDailyHistory } from "../stats/persistence";
import { mergeDailyHistory } from "../stats/dailyRitual";
import { useEffect } from "react";
import { useLang } from "../i18n/useLanguage";
import { trackEvent } from "../analytics/eventLog";
import { isSupporter } from "../monetization/supporter";
import { nextCollectionMilestone, uniqueSolvedCount } from "../progression/milestones";
import { PostageStamp } from "../components/passport/PostageStamp";

const ALL_COLLECTED = {
  en: "Every page is full",
  ru: "Все страницы собраны",
  de: "Alle Seiten sind voll",
};

export function StatsScreen() {
  const stats = useGameStore((s) => s.stats);
  const todayDailyRecord = useGameStore((s) => s.todayDailyRecord);
  const goToMenu = useGameStore((s) => s.goToMenu);
  const t = useT();
  const lang = useLang();
  const dailyHistory = mergeDailyHistory(loadDailyHistory(), todayDailyRecord);
  const winRate =
    stats.gamesPlayed > 0 ? Math.round((stats.wins / stats.gamesPlayed) * 100) : 0;
  const solvedCount = uniqueSolvedCount(stats);
  const nextMilestone = nextCollectionMilestone(stats);
  const mediumWins = stats.mediumWins ?? 0;
  const mediumLosses = stats.mediumLosses ?? 0;
  const mediumPlayed = mediumWins + mediumLosses;
  const mediumWinRate = mediumPlayed > 0 ? Math.round((mediumWins / mediumPlayed) * 100) : 0;
  const winkUses = stats.winkUses ?? 0;
  const totalMistakes = stats.totalMistakes ?? 0;
  const avgMistakes = stats.gamesPlayed > 0 ? totalMistakes / stats.gamesPlayed : 0;
  const flawlessWins = stats.flawlessWins ?? 0;

  useEffect(() => {
    trackEvent({
      name: "stats_view",
      props: {
        surface: "stats",
        has_support_flag: isSupporter() ? "yes" : "no",
        lang,
      },
    });
  }, [lang]);

  const rows: [label: string, value: string | number][] = [
    [t.stats.played, stats.gamesPlayed],
    [t.stats.wins, stats.wins],
    [t.stats.winRate, `${winRate}%`],
    [t.stats.streak, stats.currentStreak],
    [t.stats.best, stats.bestStreak],
    [t.stats.flawless, flawlessWins],
    [t.stats.avgMiss, avgMistakes.toFixed(1)],
  ];
  if (mediumPlayed > 0) {
    rows.push([t.stats.medWinRate, `${mediumWinRate}%`], [t.stats.winks, winkUses]);
  }

  return (
    <div className="mx-auto max-w-md pt-2">
      <SupporterBadge />
      <article className="fw-sheet fw-ledger px-5 pb-5 pt-6 text-left sm:px-7">
        <div className="fw-ledger-hero">
          <div>
            <h1 className="fw-display text-3xl font-extrabold">{t.menu.stats}</h1>
            <p className="mt-1 text-sm text-muted">{t.stats.solved}</p>
          </div>
          <strong className="fw-display text-accent">{solvedCount}</strong>
        </div>

        {stats.gamesPlayed === 0 ? (
          <p className="fw-hand mt-6 text-center text-xl">{t.stats.emptyRecordDetail}</p>
        ) : (
          <dl className="mt-4">
            {rows.map(([label, value]) => (
              <div key={label} className="fw-ledger-row">
                <dt>{label}</dt>
                <dd className="fw-hand">{value}</dd>
              </div>
            ))}
          </dl>
        )}

        <section
          className="mt-6 flex items-center gap-4"
          aria-labelledby="collection-progress-title"
          data-testid="stats-collection-progress"
        >
          {nextMilestone ? (
            <span className="fw-stamp-slot shrink-0">
              <span className="fw-hand">{nextMilestone.threshold}</span>
            </span>
          ) : (
            <PostageStamp
              motif="milestone_century_archive"
              color="#d5b65a"
              value="100"
              width={82}
            />
          )}
          <div className="min-w-0">
            <h2 id="collection-progress-title" className="fw-display text-xl font-bold">
              {nextMilestone ? nextMilestone.label[lang] : ALL_COLLECTED[lang]}
            </h2>
            {nextMilestone && (
              <p className="fw-hand mt-1 text-lg">
                {solvedCount} / {nextMilestone.threshold}
              </p>
            )}
          </div>
        </section>
      </article>

      <DailyFold history={dailyHistory} className="mt-6" />
      <DailyArchive history={dailyHistory} />

      <Button variant="secondary" onClick={goToMenu} className="mt-6 w-full">
        {t.stats.backToMenu}
      </Button>
    </div>
  );
}
