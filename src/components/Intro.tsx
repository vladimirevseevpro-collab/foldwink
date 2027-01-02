import { useEffect, useRef, useState } from "react";
import { bookFrame, foldingAt, MENU_BOOK, spring } from "../popup/flight";
import { birdPose, CRANE_DONE } from "../popup/growth";
import { ramp } from "../popup/vec";
import { canRenderPaper, openingScene } from "./progression/paperStage";
import { PopupCanvas } from "./progression/PopupCanvas";

export type IntroKind = "full" | "short";

const SEEN_KEY = "foldwink:intro-seen";
const LENGTH: Record<IntroKind, number> = { full: 4.9, short: 2.5 };
const FADE_S = 0.6;
/** The game never waits longer than this for the opening scene to load. */
const PATIENCE_MS = 1500;

/**
 * Which opening to show: the whole scene once, a short one on later visits,
 * nothing on a reload, a shared link, reduced motion or a slow device.
 */
export function introToPlay(): IntroKind | null {
  if (typeof window === "undefined") return null;
  const { hash, search } = window.location;
  if (hash.length > 1 || /[?&](?:vs|p)=/u.test(search)) return null;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return null;
  try {
    if (sessionStorage.getItem(SEEN_KEY)) return null;
    if (!canRenderPaper()) return null;
    return localStorage.getItem(SEEN_KEY) ? "short" : "full";
  } catch {
    return null;
  }
}

/** From now on the short opening is enough. */
function rememberSeen() {
  try {
    if (!localStorage.getItem(SEEN_KEY)) localStorage.setItem(SEEN_KEY, "1");
  } catch {
    /* the scene is only a welcome */
  }
}

/** When things happen, in seconds. The short scene begins with the book already in the air. */
const MARKS = {
  full: { land: 0.5, open: [0.85, 1.75], rise: 1.15, fold: 1.5, leave: [3.25, 4.5] },
  short: { land: 0.26, open: [0.4, 1.05], rise: 0.6, fold: null, leave: [1.15, 2.2] },
} as const;
const ZOOM = 0.96;

/** Lays the full-screen picture of the book exactly over the one on the menu. */
function ontoMenuBook(size: { width: number; height: number }): string | undefined {
  const canvas = document.querySelector('[data-testid="menu-companion"] canvas');
  const box = canvas?.getBoundingClientRect();
  if (!box?.width) return undefined;
  const { width, height, sky, zoom } = MENU_BOOK;
  const here = bookFrame(size.width, size.height, ZOOM);
  const there = bookFrame(width, height + sky, zoom, sky / (height + sky));
  const shrink = box.width / width;
  const scale = (there.unit * shrink) / here.unit;
  const x = box.left + there.x * shrink - here.x * scale;
  const y = box.top + there.y * shrink - here.y * scale;
  return `translate(${x}px, ${y}px) scale(${scale})`;
}

interface IntroProps {
  kind: IntroKind;
  /** The scene begins to fade: the menu may show itself below. */
  onLeave: () => void;
  onDone: () => void;
}

/**
 * The book drops onto the desk and opens, its rows stand up one after another, a
 * sheet folds itself into the crane, which flies out past the player. Then the
 * book takes its place on the menu.
 */
export function Intro({ kind, onLeave, onDone }: IntroProps) {
  const [size] = useState(() => ({ width: window.innerWidth, height: window.innerHeight }));
  const [exit, setExit] = useState<{ landing?: string } | null>(null);
  const leaving = exit !== null;
  const frames = useRef(0);
  const done = useRef(onDone);
  done.current = onDone;
  const leave = useRef(onLeave);
  leave.current = onLeave;
  const isOpen = useRef(false);
  const leaveNow = useRef(() => {});
  leaveNow.current = () => {
    if (!exit) setExit({ landing: isOpen.current ? ontoMenuBook(size) : undefined });
  };

  useEffect(() => {
    try {
      sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      /* the scene is only a welcome */
    }
    const late = window.setTimeout(() => {
      if (frames.current === 0) done.current();
    }, PATIENCE_MS);
    // Even if drawing stalls, the menu comes in time.
    const overdue = window.setTimeout(() => done.current(), LENGTH[kind] * 1000 + PATIENCE_MS);
    const skip = () => leaveNow.current();
    window.addEventListener("keydown", skip);
    return () => {
      window.clearTimeout(late);
      window.clearTimeout(overdue);
      window.removeEventListener("keydown", skip);
    };
  }, [kind]);

  useEffect(() => {
    if (!leaving) return;
    openingScene.left = isOpen.current;
    leave.current();
    const timer = window.setTimeout(() => done.current(), FADE_S * 1000);
    return () => window.clearTimeout(timer);
  }, [leaving]);

  const marks = MARKS[kind];
  return (
    <div
      className="fixed inset-0 z-[70] origin-top-left overflow-hidden"
      style={{
        opacity: leaving ? 0 : 1,
        transform: exit?.landing,
        pointerEvents: leaving ? "none" : undefined,
        // The book first travels, then gives way to the one below it.
        transition: `opacity ${FADE_S * 0.5}s ease-in ${exit?.landing ? FADE_S * 0.5 : 0}s, transform ${FADE_S}s cubic-bezier(0.5, 0, 0.2, 1)`,
      }}
      onPointerDown={() => leaveNow.current()}
      aria-hidden="true"
      data-testid="intro"
    >
      <PopupCanvas
        width={size.width}
        height={size.height}
        maxRatio={1.5}
        view={(time, look) => {
          frames.current += 1;
          if (time > 1) rememberSeen();
          const slow = time > 0.8 && frames.current < 8;
          if (!leaving && (slow || time > LENGTH[kind] - FADE_S))
            window.setTimeout(() => leaveNow.current());
          const open = spring((time - marks.open[0]) / (marks.open[1] - marks.open[0]), 5, 4);
          isOpen.current = time > marks.open[1];
          const leaving01 = Math.max(
            0,
            (time - marks.leave[0]) / (marks.leave[1] - marks.leave[0]),
          );
          const fold = marks.fold === null ? 1 : foldingAt(time - marks.fold + 0.42);
          const wink = marks.leave[0] + 0.35;
          return {
            kind: "book",
            time,
            look: look * 0.5 + (1 - ramp(0, marks.leave[0], time)) * 0.3,
            open: Math.min(1, open),
            smooth: true,
            title: true,
            zoom: ZOOM + 0.1 * (1 - ramp(0, marks.leave[0], time)),
            joy: ramp(wink, wink + 0.2, time) * (1 - ramp(wink + 0.8, wink + 1.1, time)),
            opening: {
              fall: Math.max(0, 1 - (time / marks.land) ** 2),
              landed: time - marks.land,
              rising: time - marks.rise,
              leaving: leaving01,
            },
            // The page arches a little, and a flat sheet has to clear it.
            bird: { ...birdPose(1_000), frame: fold * CRANE_DONE, hover: 0.055 * (1 - fold) },
            fox: {
              near: 1,
              asleep: false,
              startled: 0,
              wink: time > wink && time < wink + 0.55,
            },
          };
        }}
      />
    </div>
  );
}
