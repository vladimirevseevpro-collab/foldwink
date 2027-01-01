import { useEffect, useRef, useState } from "react";
import { birdPose, CRANE_DONE } from "../popup/growth";
import { loadArchivistProfile } from "../progression/archivistProfile";
import { canRenderPaper } from "./progression/paperStage";
import { PopupCanvas } from "./progression/PopupCanvas";

export type IntroKind = "full" | "short";

const SEEN_KEY = "foldwink:intro-seen";
const LENGTH: Record<IntroKind, number> = { full: 3.9, short: 1.9 };
const FADE_S = 0.45;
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

const ramp = (from: number, to: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** The book lands on the desk, opens, a sheet folds itself into the crane and the fox winks. */
export function Intro({ kind, onDone }: { kind: IntroKind; onDone: () => void }) {
  const [size] = useState(() => ({ width: window.innerWidth, height: window.innerHeight }));
  const [leaving, setLeaving] = useState(false);
  const frames = useRef(0);
  const done = useRef(onDone);
  done.current = onDone;
  const [ownBird] = useState(() => birdPose(loadArchivistProfile().xp));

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
    const skip = () => setLeaving(true);
    window.addEventListener("keydown", skip);
    return () => {
      window.clearTimeout(late);
      window.clearTimeout(overdue);
      window.removeEventListener("keydown", skip);
    };
  }, [kind]);

  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(() => done.current(), FADE_S * 1000);
    return () => window.clearTimeout(timer);
  }, [leaving]);

  const full = kind === "full";
  return (
    <div
      className="fixed inset-0 z-[70] transition-opacity"
      style={{ opacity: leaving ? 0 : 1, transitionDuration: `${FADE_S}s` }}
      onPointerDown={() => setLeaving(true)}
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
            window.setTimeout(() => setLeaving(true));
          const open = full ? ramp(0.4, 1.9, time) : ramp(0.1, 1.05, time);
          const fold = ramp(1.5, 2.6, time);
          const cheer = full ? [2.6, 3.3] : [1, 1.5];
          return {
            kind: "book",
            time,
            look: look + (1 - ramp(0, LENGTH[kind], time)) * 0.35,
            open,
            smooth: true,
            title: true,
            zoom: 1.08 - 0.14 * ramp(0, LENGTH[kind], time),
            joy:
              ramp(cheer[0], cheer[0] + 0.2, time) * (1 - ramp(cheer[1], cheer[1] + 0.3, time)),
            bird: full
              ? {
                  ...birdPose(1_000),
                  frame: fold * CRANE_DONE,
                  hover: 0.46 * ramp(2.1, 2.8, time),
                }
              : { ...ownBird, hover: Math.max(ownBird.hover, 0.3 * open) },
            fox: {
              near: 1,
              asleep: false,
              startled: 0,
              wink: time > cheer[0] + 0.15 && time < cheer[0] + 0.65,
            },
          };
        }}
      />
    </div>
  );
}
