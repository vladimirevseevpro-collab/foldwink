import { lazy, Suspense, useEffect, useState } from "react";
import { retryRuntimeContent, useGameStore } from "../game/state/appStore";
import { Button } from "../components/Button";
import { Wordmark } from "../components/Wordmark";
import { DailyCompleteCard } from "../components/DailyCompleteCard";
import { DailyFold } from "../components/DailyFold";
import { SoundToggle } from "../components/SoundToggle";
import { AmbienceToggle } from "../components/AmbienceToggle";
import { HapticsToggle } from "../components/HapticsToggle";
import { LanguageToggle } from "../components/LanguageToggle";
import { ThemeSelector } from "../components/ThemeSelector";
import { AboutFooter } from "../components/AboutFooter";
import { getConsentStatus, isAnalyticsConfigured, trackEvent } from "../analytics/eventLog";
import {
  CHAMPION_UNLOCK_AT,
  HARD_UNLOCK_AT,
  MEDIUM_UNLOCK_AT,
  mediumReadiness,
  hardReadiness,
  mediumReadinessDisplay,
  hardReadinessDisplay,
} from "../game/engine/readiness";
import { ENABLE_ARCHIVIST_LAYER } from "../game/config/features";
import { championIds, currentBundle, ensureNextArchiveChunk } from "../puzzles/byLang";
import { getDailyEntry } from "../puzzles/catalog";
import { isIosSafariInBrowser } from "../utils/platform";
import { useLang, useT } from "../i18n/useLanguage";
import { loadDailyHistory, checkAndProtectDailyStreakWithGraceWax } from "../stats/persistence";
import { todayLocal } from "../utils/date";
import { mergeDailyHistory, calculateDailyStreak } from "../stats/dailyRitual";
import { PrivacyPrompt } from "../components/PrivacyPrompt";
import { isSupporter } from "../monetization/supporter";
import { InstallFoldwink } from "../components/InstallFoldwink";
import { FoldwinkIcon } from "../components/FoldwinkIcon";
import { DeskObject } from "../components/menu/DeskObject";
import { PracticeDecks, type Deck } from "../components/menu/PracticeDecks";
import { MenuCompanion } from "../components/progression/MenuCompanion";
import { loadArchivistProfile } from "../progression/archivistProfile";
import { bossApproach, FOX_BOSS, isBossDefeated, OWL_BOSS } from "../progression/bosses";
import { uniqueSolvedCount } from "../progression/milestones";

const Passport = lazy(() =>
  import("../components/passport/Passport").then((module) => ({ default: module.Passport })),
);
const IronContractModal = lazy(() =>
  import("../components/IronContractModal").then((module) => ({
    default: module.IronContractModal,
  })),
);
const FoxBoss = lazy(() =>
  import("../components/progression/FoxBoss").then((module) => ({
    default: module.FoxBoss,
  })),
);

const OwlBoss = lazy(() =>
  import("../components/progression/OwlBoss").then((module) => ({
    default: module.OwlBoss,
  })),
);

const ProfileTransferDialog = lazy(() =>
  import("../components/ProfileTransferDialog").then((module) => ({
    default: module.ProfileTransferDialog,
  })),
);

const ZEN_LABEL = { en: "Zen", ru: "Дзен", de: "Zen" };
const MASTERY_LABEL = { en: "Challenge", ru: "Испытание", de: "Prüfung" };
/** Nothing can be done about it, so it is a quiet line and not an alarm. */
const STORAGE_NOTE = {
  en: "Your progress lasts here until you close the game.",
  ru: "Здесь прогресс хранится, пока игра открыта.",
  de: "Dein Fortschritt bleibt hier, bis du das Spiel schließt.",
};
const TRANSFER_LABEL = {
  en: "Move progress",
  ru: "Перенести прогресс",
  de: "Fortschritt übertragen",
};

export function MenuScreen() {
  const startEasy = useGameStore((s) => s.startEasy);
  const startMedium = useGameStore((s) => s.startMedium);
  const startHard = useGameStore((s) => s.startHard);
  const startChampion = useGameStore((s) => s.startChampion);
  const startDaily = useGameStore((s) => s.startDaily);
  const startZen = useGameStore((s) => s.startZen);
  const active = useGameStore((s) => s.active);
  const puzzle = useGameStore((s) => s.puzzle);
  const resumeActive = useGameStore((s) => s.resumeActive);
  const showStats = useGameStore((s) => s.showStats);
  const openHowToPlay = useGameStore((s) => s.openHowToPlay);
  const lang = useLang();
  const contentIssue = useGameStore((s) => s.contentIssue);
  const nothingIsSaved = useGameStore((s) => s.persistenceIssue === "unavailable");

  // Subscribe to `lang` so that a language switch re-renders the menu with
  // the matching pool. The bundle itself is read each render via currentBundle().
  void lang;
  const bundle = currentBundle();
  const loadedPoolSize = bundle.pool.length;
  const langHardPool = bundle.hard;
  const stats = useGameStore((s) => s.stats);
  const todayDailyRecord = useGameStore((s) => s.todayDailyRecord);
  const t = useT();
  const todayLabel = formatTodayLabel(lang);
  const dailyHistory = mergeDailyHistory(loadDailyHistory(), todayDailyRecord);
  const [consentStatus, setConsent] = useState(() => getConsentStatus());
  const [isPassportOpen, setIsPassportOpen] = useState(false);
  const [isContractOpen, setIsContractOpen] = useState(false);
  const [isFoxOpen, setIsFoxOpen] = useState(false);
  const [isOwlOpen, setIsOwlOpen] = useState(false);
  const [graceWaxNotice, setGraceWaxNotice] = useState<string | null>(null);
  const [isTransferOpen, setIsTransferOpen] = useState(false);
  const [retryingContent, setRetryingContent] = useState(false);

  useEffect(() => {
    const res = checkAndProtectDailyStreakWithGraceWax(todayLocal());
    if (res.applied) {
      setGraceWaxNotice(t.daily.graceWaxApplied);
    }
  }, [t.daily.graceWaxApplied]);

  useEffect(() => {
    trackEvent({
      name: "menu_view",
      props: {
        surface: "menu",
        has_support_flag: isSupporter() ? "yes" : "no",
        lang,
      },
    });
  }, [lang]);

  useEffect(() => {
    const handler = (event: Event): void => {
      const next = (event as CustomEvent<ReturnType<typeof getConsentStatus>>).detail;
      if (next) setConsent(next);
    };
    window.addEventListener("foldwink:privacy-consent-changed", handler);
    return () => window.removeEventListener("foldwink:privacy-consent-changed", handler);
  }, []);

  // A persisted snapshot remains playable offline even when the current
  // language manifest cannot be fetched. Do not hide its Continue affordance
  // behind the runtime-content unavailable state.
  const hasResumableSnapshot = Boolean(active && puzzle && !active.result);
  const empty = loadedPoolSize === 0 && !hasResumableSnapshot;
  const dailyDone = !!todayDailyRecord;
  const profile = loadArchivistProfile();
  const foxBeaten = isBossDefeated(profile, FOX_BOSS);
  const owlBeaten = isBossDefeated(profile, OWL_BOSS);
  const owlApproach = owlBeaten
    ? 1
    : foxBeaten
      ? bossApproach(uniqueSolvedCount(stats), OWL_BOSS)
      : 0;
  const dailyAvailable = Boolean(getDailyEntry(lang, todayLocal()));
  const mReadiness = mediumReadiness(stats);
  const mDisplay = mediumReadinessDisplay(mReadiness, t);

  const hReadiness = hardReadiness(stats, langHardPool.length);
  const hDisplay = hardReadinessDisplay(hReadiness, t);

  // A newcomer's desk holds only what can be opened soon.
  const pastBeginning = mReadiness.unlocked || hReadiness.unlocked;

  // The first payload of some languages has no Master board, which hid the
  // deck until a game was played. Fetch the next one for whoever may see it.
  useSyncMasterDeck(pastBeginning && loadedPoolSize > 0 && langHardPool.length === 0);

  const easyWins = Math.max(0, stats.wins - (stats.mediumWins ?? 0) - (stats.hardWins ?? 0));
  const decks: Deck[] = [
    { id: "easy", label: t.difficulty.easy, locked: false, onOpen: startEasy },
    {
      id: "medium",
      label: t.difficulty.medium,
      lockedLabel: t.menu.mediumLocked,
      locked: !mReadiness.unlocked,
      progress: { done: easyWins, of: MEDIUM_UNLOCK_AT },
      onOpen: startMedium,
    },
  ];
  if (hReadiness.hasContent && pastBeginning) {
    decks.push({
      id: "hard",
      label: t.difficulty.hard,
      lockedLabel: t.menu.masterLocked,
      locked: !hReadiness.unlocked,
      progress: { done: stats.mediumWins ?? 0, of: HARD_UNLOCK_AT },
      onOpen: startHard,
    });
  }
  const champions = championIds(lang);
  const hardWins = stats.hardWins ?? 0;
  const championOpen = hardWins >= CHAMPION_UNLOCK_AT;
  if (champions.length > 0 && hReadiness.unlocked) {
    decks.push({
      id: "champion",
      label: t.difficulty.champion,
      lockedLabel: t.readiness.championLocked,
      locked: !championOpen,
      progress: { done: hardWins, of: CHAMPION_UNLOCK_AT },
      tally: {
        done: champions.filter((id) => stats.solvedPuzzleIds.includes(id)).length,
        of: champions.length,
      },
      onOpen: startChampion,
    });
  }
  const lockedHint = !mReadiness.unlocked
    ? mDisplay.caption
    : hReadiness.hasContent && !hReadiness.unlocked
      ? hDisplay.caption
      : champions.length > 0 && !championOpen && hReadiness.unlocked
        ? t.readiness.moreMasterWins(CHAMPION_UNLOCK_AT - hardWins)
        : null;

  return (
    <div className="flex flex-col items-center text-center gap-3 pt-1 sm:pt-3">
      <Wordmark size="lg" animated showSublabel={false} subtitle={t.menu.subtitle} />

      {isAnalyticsConfigured() && consentStatus === "unknown" && <PrivacyPrompt />}

      {empty ? (
        <div className="fw-sheet w-full max-w-xs px-5 py-6 text-center">
          <div className="text-[10px] uppercase text-muted mb-2">
            {contentIssue ? t.menu.contentUnavailable : t.menu.emptyPool}
          </div>
          <p className="text-sm text-text">
            {contentIssue ? t.menu.contentUnavailableDetail : t.menu.emptyPoolDetail}
          </p>
          {contentIssue && (
            <Button
              variant="secondary"
              className="mt-4"
              disabled={retryingContent}
              onClick={() => {
                setRetryingContent(true);
                void retryRuntimeContent().finally(() => setRetryingContent(false));
              }}
            >
              {t.menu.retryContent}
            </Button>
          )}
        </div>
      ) : (
        <div className="fw-menu">
          <div className="fw-menu-side">
            {active && puzzle && !active.result && (
              <section
                className="fw-sheet w-full max-w-[24rem] p-4 text-left"
                aria-labelledby="continue-puzzle-title"
                data-testid="menu-continue-card"
              >
                <div className="fw-kicker text-accent">{t.menu.continueGame}</div>
                <h2
                  id="continue-puzzle-title"
                  className="mt-1 text-lg font-extrabold text-text"
                >
                  {puzzle.title}
                </h2>
                <p className="mt-1 fw-body-copy text-muted">{t.menu.continueGameDetail}</p>
                <Button className="mt-3 w-full" onClick={resumeActive}>
                  {t.menu.continueGame}
                </Button>
              </section>
            )}

            <section
              className="fw-letter w-full max-w-[24rem] p-4 text-left sm:p-5"
              aria-labelledby="today-puzzle-title"
              data-testid="menu-today-card"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 pt-1">
                  <div className="fw-kicker fw-letter-accent flex items-center gap-1.5">
                    <FoldwinkIcon name="today" size={14} />
                    {t.daily.todayMarker}
                  </div>
                  <h2 id="today-puzzle-title" className="fw-letter-title mt-1.5 text-ink">
                    {t.daily.label}
                  </h2>
                  <p className="mt-1.5 text-sm leading-snug text-ink/75">{todayLabel}</p>
                </div>
                <div className="fw-calendar-leaf" aria-hidden="true">
                  <span className="fw-display">{new Date().getDate()}</span>
                </div>
              </div>
              <Button
                variant={dailyDone ? "secondary" : "primary"}
                className="mt-4 w-full"
                onClick={startDaily}
                disabled={!dailyAvailable}
                data-testid="menu-daily-action"
              >
                {dailyAvailable
                  ? dailyDone
                    ? t.menu.replayDaily
                    : t.menu.playDaily
                  : t.menu.dailyUnavailable}
              </Button>
              {!dailyAvailable && (
                <p className="mt-2 text-xs leading-relaxed text-ink/75" role="status">
                  {t.menu.dailyUnavailableDetail}
                </p>
              )}
            </section>

            {dailyDone && todayDailyRecord && (
              <DailyCompleteCard
                record={todayDailyRecord}
                currentStreak={calculateDailyStreak(dailyHistory, todayLocal())}
              />
            )}

            {ENABLE_ARCHIVIST_LAYER && (
              <MenuCompanion
                folds={profile.xp}
                foxApproach={foxBeaten ? 1 : bossApproach(uniqueSolvedCount(stats), FOX_BOSS)}
                foxBeaten={foxBeaten}
                onOpenFox={() => setIsFoxOpen(true)}
                owlApproach={owlApproach}
                owlBeaten={owlBeaten}
                onOpenOwl={() => setIsOwlOpen(true)}
              />
            )}

            {graceWaxNotice && (
              <div className="fw-sheet flex w-full max-w-[24rem] items-center justify-between p-3 text-left text-sm">
                <span className="font-medium">{graceWaxNotice}</span>
                <button
                  type="button"
                  onClick={() => setGraceWaxNotice(null)}
                  className="min-h-11 min-w-11 text-lg text-muted hover:text-text"
                  aria-label={t.about.close}
                >
                  ×
                </button>
              </div>
            )}

            <DailyFold history={dailyHistory} className="w-full max-w-[24rem]" />
          </div>

          <div className="fw-menu-side">
            <section
              className="mt-3 w-full max-w-[24rem]"
              aria-label={t.menu.practice}
              data-testid="menu-practice"
            >
              <PracticeDecks decks={decks} />
              {lockedHint && (
                <p
                  className="mt-2 text-[13px] leading-relaxed text-text"
                  data-testid="menu-medium-progress-hint"
                >
                  {lockedHint}
                </p>
              )}
            </section>

            <nav className="fw-objects mt-2 w-full max-w-[24rem]">
              <DeskObject name="ledger" label={t.menu.stats} onClick={showStats} />
              {ENABLE_ARCHIVIST_LAYER && (
                <DeskObject
                  name="passport"
                  label={t.passport.tabPassport}
                  onClick={() => setIsPassportOpen(true)}
                />
              )}
              <DeskObject
                name="stone"
                label={ZEN_LABEL[lang]}
                badge={stats.zenStreak ? ` · ${stats.zenStreak}` : null}
                onClick={startZen}
                testId="menu-zen-button"
              />
              {ENABLE_ARCHIVIST_LAYER && pastBeginning && (
                <DeskObject
                  name="letter"
                  label={MASTERY_LABEL[lang]}
                  onClick={() => setIsContractOpen(true)}
                  testId="menu-mastery-button"
                />
              )}
            </nav>
          </div>

          <Suspense
            fallback={
              <div
                className="fixed inset-0 z-50 grid place-items-center fw-table text-sm text-text"
                role="status"
              >
                {lang === "ru" ? "Загрузка…" : lang === "de" ? "Wird geladen…" : "Loading…"}
              </div>
            }
          >
            {ENABLE_ARCHIVIST_LAYER && isPassportOpen && (
              <Passport onClose={() => setIsPassportOpen(false)} />
            )}

            {ENABLE_ARCHIVIST_LAYER && isContractOpen && (
              <IronContractModal onClose={() => setIsContractOpen(false)} />
            )}

            {ENABLE_ARCHIVIST_LAYER && isFoxOpen && (
              <FoxBoss onClose={() => setIsFoxOpen(false)} />
            )}

            {ENABLE_ARCHIVIST_LAYER && isOwlOpen && (
              <OwlBoss onClose={() => setIsOwlOpen(false)} />
            )}

            {isTransferOpen && (
              <ProfileTransferDialog language={lang} onClose={() => setIsTransferOpen(false)} />
            )}
          </Suspense>
        </div>
      )}

      <div className="fw-footer flex w-full max-w-sm flex-col items-center gap-3 text-[13px] text-muted">
        {nothingIsSaved && (
          <p className="text-center" role="status" data-testid="menu-storage-note">
            {STORAGE_NOTE[lang]}
          </p>
        )}
        <ThemeSelector />
        <div className="flex flex-wrap items-center justify-center gap-2">
          <SoundToggle />
          <AmbienceToggle />
          <HapticsToggle />
          <LanguageToggle />
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
          <button
            type="button"
            onClick={openHowToPlay}
            className="min-h-8 text-muted hover:text-text underline-offset-2 hover:underline transition-colors"
          >
            {t.onboarding.menuLink}
          </button>
          <button
            type="button"
            onClick={() => setIsTransferOpen(true)}
            className="min-h-8 text-muted hover:text-text underline-offset-2 hover:underline transition-colors"
            data-testid="open-profile-transfer"
          >
            {TRANSFER_LABEL[lang]}
          </button>
          <AboutFooter />
          <InstallFoldwink />
        </div>
      </div>

      {isIosSafariInBrowser() && (
        <p className="text-[10px] text-muted text-center max-w-xs leading-relaxed mt-1">
          <span className="text-accent">{t.menu.iphoneTip}</span> — {t.menu.iphoneTipBody}
        </p>
      )}
    </div>
  );
}

function useSyncMasterDeck(missing: boolean): void {
  useGameStore((s) => s.poolSize);
  const lang = useLang();
  useEffect(() => {
    if (!missing) return;
    void ensureNextArchiveChunk(lang)
      .then(() => useGameStore.setState({ poolSize: currentBundle().pool.length }))
      .catch(() => {
        // Offline without that payload: the deck stays away, as before.
      });
  }, [missing, lang]);
}

/** "Saturday, 10 October" in the player's language; the tagline already sits under the wordmark. */
function formatTodayLabel(lang: string): string {
  try {
    const label = new Intl.DateTimeFormat(lang, {
      weekday: "long",
      day: "numeric",
      month: "long",
    }).format(new Date());
    return label.charAt(0).toLocaleUpperCase(lang) + label.slice(1);
  } catch {
    return new Date().toDateString();
  }
}
