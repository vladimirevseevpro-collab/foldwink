import { useEffect, useId, useRef, useState } from "react";
import { Button } from "./Button";
import { BrandMark } from "./BrandMark";
import { Card } from "./Card";
import { motifForGroup } from "../figures/motifs";
import { FoldCrane } from "./FoldCrane";
import { Grid } from "./Grid";
import { LanguageToggle } from "./LanguageToggle";
import { OrigamiFoldLockRow } from "./OrigamiFoldLockRow";
import { useT, useLang } from "../i18n/useLanguage";
import { trackEvent } from "../analytics/eventLog";
import { useFeedback } from "../feedback/useFeedback";
import { SELECTION_SIZE } from "../game/types/game";
import {
  FIRST_BOARD_ORDER,
  nextNudge,
  sameGroup,
  SUBMIT_NUDGE,
  type FirstGroup,
} from "../game/engine/firstBoard";

interface Props {
  onDismiss: () => void;
  presentation?: "page" | "dialog";
  onComplete?: () => void;
  onSkip?: () => void;
}

/** How long the player may look around before the board offers a nudge. */
const FIRST_NUDGE_MS = 1800;
const NUDGE_MS = 4500;
/** Lets the last crane leave the screen before the first real puzzle opens. */
const FAREWELL_MS = 1900;

/**
 * The first run is a tiny real board, not a lesson: eight cards, two groups, no
 * instructions. If the player pauses, light falls on one useful card, and the
 * Submit button only surfaces once four cards are folded. Mistakes cost nothing.
 * Screen readers get the rules as text; so does the help dialog in the menu.
 */
export function Onboarding({ onDismiss, presentation = "dialog", onComplete, onSkip }: Props) {
  const t = useT();
  const lang = useLang();
  const feedback = useFeedback();
  const isDialog = presentation === "dialog";
  const [selected, setSelected] = useState<string[]>([]);
  const [solved, setSolved] = useState<FirstGroup[]>([]);
  const [missed, setMissed] = useState(false);
  const [shake, setShake] = useState(false);
  const [nudge, setNudge] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const descriptionId = useId();

  const groups: readonly FirstGroup[] = t.onboarding.demoGroups;
  const items = groups.flatMap((group) => group.items);
  const open = groups.filter((group) => !solved.includes(group));
  const done = open.length === 0;
  const ready = selected.length === SELECTION_SIZE;

  const skip = () => {
    trackEvent({
      name: "onboarding_skipped",
      props: { surface: "onboarding", context: "onboarding", outcome: "skip", lang },
    });
    onSkip?.();
    onDismiss();
  };

  useEffect(() => {
    if (isDialog) returnFocusRef.current = document.activeElement as HTMLElement;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        skip();
        return;
      }
      if (!isDialog || event.key !== "Tab") return;
      const focusable = rootRef.current?.querySelectorAll<HTMLElement>(
        "button:not([disabled]), a[href]",
      );
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      if (isDialog) returnFocusRef.current?.focus();
    };
    // Escape uses the stable dismissal contract; the callback is intentionally local to this dialog.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDialog, onDismiss, onSkip]);

  // The first-run page must not pre-focus a card: on phones the focus ring is
  // indistinguishable from a selected card. After a solve the focused button
  // is gone, so focus moves on to the next card.
  useEffect(() => {
    if (!isDialog && solved.length === 0) return;
    boardRef.current?.querySelector<HTMLElement>(".fw-card")?.focus();
  }, [isDialog, solved]);

  const startedTrackedRef = useRef(false);
  useEffect(() => {
    if (startedTrackedRef.current) return;
    startedTrackedRef.current = true;
    trackEvent({
      name: "onboarding_started",
      props: { surface: "onboarding", context: "onboarding", lang },
    });
  }, [lang]);

  // Another language means other words: start the little board over.
  useEffect(() => {
    setSelected([]);
    setSolved([]);
    setMissed(false);
  }, [lang]);

  // Any touch puts the light out; the next pause brings it back.
  useEffect(() => {
    setNudge(null);
    if (done) return;
    const untouched = selected.length === 0 && solved.length === 0;
    const timer = window.setTimeout(
      () => setNudge(nextNudge(open, selected, missed)),
      untouched ? FIRST_NUDGE_MS : NUDGE_MS,
    );
    return () => window.clearTimeout(timer);
    // `open` is derived from `solved`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, solved, missed, done]);

  useEffect(() => {
    if (!done) return;
    const timer = window.setTimeout(() => {
      onComplete?.();
      onDismiss();
    }, FAREWELL_MS);
    return () => window.clearTimeout(timer);
    // The farewell runs once per finished board.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  const toggle = (value: string) => {
    const isSelected = selected.includes(value);
    if (!isSelected && ready) return;
    feedback(isSelected ? "deselect" : "select");
    setMissed(false);
    setSelected(isSelected ? selected.filter((item) => item !== value) : [...selected, value]);
  };

  const submit = () => {
    const group = sameGroup(open, selected);
    if (!group) {
      feedback("wrong");
      setMissed(true);
      setShake(true);
      window.setTimeout(() => setShake(false), 400);
      return;
    }
    feedback("correct");
    feedback("fold");
    trackEvent({
      name: "onboarding_step_completed",
      props: { surface: "onboarding", context: "onboarding", lang },
    });
    setSolved([...solved, group]);
    setSelected([]);
    setMissed(false);
  };

  const lastSolved = solved[solved.length - 1];

  return (
    <div
      ref={rootRef}
      data-testid="onboarding"
      className={
        isDialog
          ? "fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3"
          : "flex min-h-[calc(100dvh-6rem)] w-full flex-col items-center justify-center"
      }
      role={isDialog ? "dialog" : "region"}
      aria-modal={isDialog ? "true" : undefined}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
    >
      <div
        className={
          isDialog
            ? "w-full max-w-2xl rounded-2xl border border-line bg-surface p-4 shadow-2xl sm:p-6"
            : "w-full max-w-2xl"
        }
      >
        <div className="mb-5 flex items-center justify-between">
          <LanguageToggle />
          <button
            type="button"
            onClick={skip}
            className="min-h-11 rounded-lg px-3 text-sm font-semibold text-muted hover:text-text"
          >
            {t.onboarding.skip}
          </button>
        </div>

        {!isDialog && (
          <div className="mb-6 flex justify-center">
            <BrandMark size={52} />
          </div>
        )}
        <h2 id={titleId} className={isDialog ? "fw-screen-title mb-1" : "sr-only"}>
          {t.onboarding.howToPlay}
        </h2>
        <p
          id={descriptionId}
          className={isDialog ? "mb-4 text-base leading-relaxed text-muted" : "sr-only"}
        >
          {t.onboarding.rules}
        </p>

        <div ref={boardRef} className="relative">
          <FoldCrane
            selection={selected}
            triggerKey={solved.length}
            colorIndex={lastSolved ? groups.indexOf(lastSolved) : 0}
            motif={lastSolved ? motifForGroup(lastSolved) : "crane"}
          />
          <Grid label={t.onboarding.demoGroupAria} shake={shake}>
            {solved.map((group) => (
              <OrigamiFoldLockRow
                key={group.label}
                group={{ id: group.label, label: group.label, items: [...group.items] }}
                colorIndex={groups.indexOf(group)}
                isNew={group === lastSolved}
              />
            ))}
            {FIRST_BOARD_ORDER.map((index) => items[index])
              .filter((value) => open.some((group) => group.items.includes(value)))
              .map((value, index) => (
                <div key={value} className={nudge === value ? "fw-beckon" : undefined}>
                  <Card
                    value={value}
                    state={selected.includes(value) ? "selected" : "idle"}
                    dealIndex={solved.length === 0 ? index : undefined}
                    onClick={() => toggle(value)}
                  />
                </div>
              ))}
          </Grid>
        </div>

        <div className="relative mt-5 flex h-14 items-center justify-center">
          <div
            className={`flex gap-3 transition-opacity duration-300 ${ready || done ? "opacity-0" : ""}`}
            aria-hidden="true"
          >
            {Array.from({ length: SELECTION_SIZE }, (_, i) => (
              <span key={i} className="fw-count-dot" data-on={i < selected.length} />
            ))}
          </div>
          <Button
            className={`fw-surface absolute min-w-48 ${ready ? "" : "invisible"} ${
              nudge === SUBMIT_NUDGE ? "fw-beckon" : ""
            }`}
            data-ready={ready}
            disabled={!ready}
            onClick={submit}
          >
            {t.game.submit}
          </Button>
        </div>
        <p className="sr-only" aria-live="polite">
          {lastSolved && selected.length === 0
            ? lastSolved.label
            : t.onboarding.selectedCount(selected.length, SELECTION_SIZE)}
        </p>
      </div>
    </div>
  );
}
