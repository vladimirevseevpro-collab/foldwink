import { useRef, useState, type KeyboardEvent } from "react";
import { useFeedback } from "../../feedback/useFeedback";
import { useGameStore } from "../../game/state/appStore";
import { useProgressionStrings } from "../../i18n/progressionStrings";
import type { Lang } from "../../i18n/strings";
import { useLang, useT } from "../../i18n/useLanguage";
import { loadArchivistProfile } from "../../progression/archivistProfile";
import { companionForm } from "../../progression/companion";
import { COLLECTION_MILESTONES, uniqueSolvedCount } from "../../progression/milestones";
import { NIBS, SEALS, STAMP_COLLECTION, TITLES } from "../../progression/stamps";
import { DialogShell } from "../DialogShell";
import { CompanionCrane } from "../progression/CompanionCrane";
import { Pen } from "./Pen";
import { PostageStamp } from "./PostageStamp";
import { WaxSeal } from "./WaxSeal";
import "../../styles/passport.css";

interface Props {
  onClose: () => void;
}

type Page = "passport" | "stamps";
const PAGES: readonly Page[] = ["passport", "stamps"];

const COPY: Record<
  Lang,
  { title: string; pens: string; seals: string; empty: string; untold: string }
> = {
  en: {
    title: "Title",
    pens: "Pens",
    seals: "Seals",
    empty: "Every place waits for its stamp.",
    untold: "Nobody has seen this one yet.",
  },
  ru: {
    title: "Титул",
    pens: "Перья",
    seals: "Печати",
    empty: "Каждое место ждёт свою марку.",
    untold: "Эту марку ещё никто не видел.",
  },
  de: {
    title: "Titel",
    pens: "Federn",
    seals: "Siegel",
    empty: "Jeder Platz wartet auf seine Marke.",
    untold: "Diese Marke hat noch niemand gesehen.",
  },
};

function labelOf(item: { label: string; labelRu: string; labelDe: string }, lang: Lang) {
  return lang === "ru" ? item.labelRu : lang === "de" ? item.labelDe : item.label;
}

function titleOf(id: string, lang: Lang): string {
  const item = TITLES.find((title) => title.id === id) ?? TITLES[0];
  return lang === "ru" ? item.labelRu : lang === "de" ? item.labelDe : item.labelEn;
}

/** The line of chevrons at the foot of a passport, made of the player's own numbers. */
function machineLine(form: string, folds: number, solved: number): string {
  const digits = (n: number, length: number) => String(n).padStart(length, "0");
  return `P<FOLDWINK<<${form.toUpperCase()}<${digits(folds, 6)}<<${digits(solved, 4)}`
    .padEnd(36, "<")
    .slice(0, 36);
}

/**
 * The player's booklet on the desk. There is nothing to fill in: a pen from the
 * tray rewrites the title in its own ink, a seal presses itself into the page.
 */
export function Passport({ onClose }: Props) {
  const lang = useLang();
  const t = useT();
  const s = useProgressionStrings();
  const copy = COPY[lang];
  const feedback = useFeedback();
  const stats = useGameStore((state) => state.stats);
  const updateProfileCosmetic = useGameStore((state) => state.updateProfileCosmetic);
  const [profile, setProfile] = useState(loadArchivistProfile);
  const [page, setPage] = useState<Page>("passport");
  // Counters restart the writing and the pressing even for the same choice.
  const [written, setWritten] = useState(0);
  const [pressed, setPressed] = useState(0);
  const [stampId, setStampId] = useState<string | null>(null);
  const tabs = useRef<Record<Page, HTMLButtonElement | null>>({ passport: null, stamps: null });

  const solved = uniqueSolvedCount(stats);
  const form = companionForm(profile.xp);
  const title = titleOf(profile.titleId, lang);

  const choose = (key: "sealId" | "nibId" | "titleId", value: string): boolean => {
    if (!updateProfileCosmetic(key, value)) return false;
    setProfile((current) => ({ ...current, [key]: value }));
    return true;
  };

  const write = (key: "nibId" | "titleId", value: string) => {
    if (!choose(key, value)) return;
    setWritten((n) => n + 1);
    feedback("shuffle");
  };

  const nextTitle = () => {
    const index = TITLES.findIndex((item) => item.id === profile.titleId);
    write("titleId", TITLES[(index + 1) % TITLES.length].id);
  };

  const press = (value: string) => {
    if (!choose("sealId", value)) return;
    setPressed((n) => n + 1);
    feedback("submit");
  };

  const turnTo = (next: Page) => {
    if (next === page) return;
    setPage(next);
    feedback("fold");
  };

  const onTabKey = (event: KeyboardEvent) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const next = page === "passport" ? "stamps" : "passport";
    turnTo(next);
    tabs.current[next]?.focus();
  };

  const milestone = COLLECTION_MILESTONES.find((item) => item.id === stampId);
  const early = STAMP_COLLECTION.find((item) => item.id === stampId);
  const story = milestone
    ? { name: milestone.label[lang], text: milestone.detail[lang] }
    : early
      ? profile.collectedStampIds.includes(early.id)
        ? lang === "ru"
          ? { name: early.nameRu, text: early.provenanceRu }
          : lang === "de"
            ? { name: early.nameDe, text: early.provenanceDe }
            : { name: early.nameEn, text: early.provenanceEn }
        : { name: "", text: copy.untold }
      : solved === 0
        ? { name: "", text: copy.empty }
        : null;

  const pickStamp = (id: string) => {
    setStampId((current) => (current === id ? null : id));
    feedback("select");
  };

  return (
    <DialogShell
      onClose={onClose}
      titleId="passport-heading"
      testId="passport-dialog"
      surface="bare"
      panelClassName="fw-passport"
    >
      <h2 id="passport-heading" className="sr-only">
        {t.passport.tabPassport}
      </h2>
      <div className="fw-passport-tabs" role="tablist" aria-label={t.passport.tabPassport}>
        {PAGES.map((id) => (
          <button
            key={id}
            ref={(node) => {
              tabs.current[id] = node;
            }}
            type="button"
            id={`${id}-tab`}
            role="tab"
            aria-selected={page === id}
            aria-controls={`${id}-panel`}
            tabIndex={page === id ? 0 : -1}
            onClick={() => turnTo(id)}
            onKeyDown={onTabKey}
          >
            {id === "passport" ? t.passport.tabPassport : t.passport.tabStamps}
          </button>
        ))}
        <button
          type="button"
          onClick={onClose}
          aria-label={s.close}
          className="fw-passport-close"
          data-testid="passport-close"
        >
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path d="m6 6 12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" />
          </svg>
        </button>
      </div>

      {page === "passport" ? (
        <div
          key="passport"
          id="passport-panel"
          role="tabpanel"
          aria-labelledby="passport-tab"
          className="fw-booklet"
        >
          <div className="fw-page fw-page-top">
            <svg className="fw-rosette" viewBox="-100 -100 200 200" aria-hidden="true">
              {Array.from({ length: 30 }, (_, i) => (
                <ellipse key={i} rx="96" ry={i % 2 ? 22 : 46} transform={`rotate(${i * 6})`} />
              ))}
            </svg>
            <div className="fw-photo">
              <CompanionCrane folds={profile.xp} size={132} />
            </div>
            <div className="min-w-0 flex-1 text-left">
              <div className="fw-display text-[2rem] font-extrabold leading-none [overflow-wrap:anywhere]">
                {s.forms[form.id]}
              </div>
              <div className="fw-hand mt-2 text-xl" data-ink={profile.nibId}>
                {s.folds(profile.xp)}
              </div>
            </div>
          </div>

          <div className="fw-page fw-page-bottom">
            <button
              type="button"
              className="fw-title-line"
              onClick={nextTitle}
              aria-label={`${copy.title}: ${title}`}
              data-testid="passport-title"
            >
              <span
                key={written}
                className="fw-hand fw-writing"
                data-ink={profile.nibId}
                aria-live="polite"
              >
                {title}
              </span>
              <span key={`pen-${written}`} className="fw-writing-pen" aria-hidden="true">
                <Pen nibId={profile.nibId} length={150} />
              </span>
            </button>
            <span key={pressed} className="fw-pressed-seal" data-fresh={pressed > 0}>
              <WaxSeal sealId={profile.sealId} size={96} />
            </span>
            <div className="fw-machine-line" aria-hidden="true">
              {machineLine(form.id, profile.xp, solved)}
            </div>
          </div>
        </div>
      ) : (
        <div
          key="stamps"
          id="stamps-panel"
          role="tabpanel"
          aria-labelledby="stamps-tab"
          className="fw-booklet"
        >
          <div className="fw-page fw-album">
            <div className="fw-album-row" data-testid="passport-milestone-pages">
              {COLLECTION_MILESTONES.map((item) => {
                const earned = solved >= item.threshold;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className="fw-stamp-place"
                    data-earned={earned}
                    data-open={stampId === item.id}
                    aria-pressed={stampId === item.id}
                    aria-label={`${item.label[lang]}, ${Math.min(solved, item.threshold)}/${item.threshold}`}
                    onClick={() => pickStamp(item.id)}
                  >
                    {earned ? (
                      <PostageStamp
                        motif={item.id}
                        color={item.color}
                        value={String(item.threshold)}
                        width={82}
                      />
                    ) : (
                      <span className="fw-stamp-slot">
                        <span className="fw-hand">{item.threshold}</span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <div className="fw-album-row fw-album-small">
              {STAMP_COLLECTION.map((item) => {
                const collected = profile.collectedStampIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    className="fw-stamp-place"
                    data-earned={collected}
                    data-open={stampId === item.id}
                    aria-pressed={stampId === item.id}
                    aria-label={
                      collected
                        ? lang === "ru"
                          ? item.nameRu
                          : lang === "de"
                            ? item.nameDe
                            : item.nameEn
                        : copy.untold
                    }
                    onClick={() => pickStamp(item.id)}
                  >
                    {collected ? (
                      <PostageStamp motif={item.id} color={item.color} width={46} />
                    ) : (
                      <span className="fw-stamp-slot" />
                    )}
                  </button>
                );
              })}
            </div>
            <div className="fw-story" role="status">
              {story && (
                <p key={stampId}>
                  {story.name && (
                    <span className="fw-display block text-lg font-bold">{story.name}</span>
                  )}
                  <span className="fw-hand text-lg" data-ink={profile.nibId}>
                    {story.text}
                  </span>
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {page === "passport" && (
        <div className="fw-tray">
          <div className="fw-tray-seals" role="group" aria-label={copy.seals}>
            {SEALS.map((item) => (
              <button
                key={item.id}
                type="button"
                className="fw-tool"
                aria-pressed={profile.sealId === item.id}
                aria-label={labelOf(item, lang)}
                onClick={() => press(item.id)}
                data-testid={`passport-${item.id}`}
              >
                <WaxSeal sealId={item.id} size={46} />
              </button>
            ))}
          </div>
          <div className="fw-tray-pens" role="group" aria-label={copy.pens}>
            {NIBS.map((item) => (
              <button
                key={item.id}
                type="button"
                className="fw-tool"
                aria-pressed={profile.nibId === item.id}
                aria-label={labelOf(item, lang)}
                onClick={() => write("nibId", item.id)}
                data-testid={`passport-${item.id}`}
              >
                <Pen nibId={item.id} length={158} />
              </button>
            ))}
          </div>
        </div>
      )}
    </DialogShell>
  );
}
