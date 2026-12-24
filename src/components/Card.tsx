import {
  useRef,
  useCallback,
  useState,
  useEffect,
  useLayoutEffect,
  type CSSProperties,
} from "react";
import {
  SOLVED_CARD_DEPTH_CLASSES,
  SOLVED_COLOR_CLASSES,
  SOLVED_GROUP_MARKERS,
} from "../game/solvedColors";
import { MOTION_CLASS } from "../styles/motion";
import { bestHyphenation } from "../utils/hyphenate";
import { FoldedCorner } from "./FoldedCorner";

let measureCtx: CanvasRenderingContext2D | null | undefined;
function getMeasureCtx(): CanvasRenderingContext2D | null {
  if (measureCtx !== undefined) return measureCtx;
  try {
    measureCtx = document.createElement("canvas").getContext("2d");
  } catch {
    measureCtx = null;
  }
  return measureCtx;
}

/** Below this a word is broken with a hyphen instead of shrinking further. */
const COMFORT_PX = 10.5;
/** Smallest font size a label may ever get. */
const MIN_FIT_PX = 8.5;

const SEPARATORS = /([\s\-\u2010\u2011/]+)/u;

/**
 * Shrinks the label so its longest unbreakable word fits on one line.
 * Without this, narrow phones broke German/Russian words mid-word with no
 * hyphen ("Trompet|e", "Kontrabas|ss"). A word that would need tiny print is
 * reported back instead, and the card breaks it between syllables.
 */
function useFitLongestWord(
  value: string,
  buttonRef: React.RefObject<HTMLButtonElement>,
  textRef: React.RefObject<HTMLSpanElement>,
): string | null {
  const [broken, setBroken] = useState<string | null>(null);
  useLayoutEffect(() => {
    const button = buttonRef.current;
    const text = textRef.current;
    if (!button || !text || typeof window === "undefined") return;
    let frame = 0;
    const fit = () => {
      text.style.fontSize = "";
      const ctx = getMeasureCtx();
      if (!ctx) return;
      const textStyle = window.getComputedStyle(text);
      const buttonStyle = window.getComputedStyle(button);
      const base = parseFloat(textStyle.fontSize);
      const available =
        button.clientWidth -
        parseFloat(buttonStyle.paddingLeft || "0") -
        parseFloat(buttonStyle.paddingRight || "0") -
        2 -
        // A solved card carries its group marker in front of the first word.
        (text.querySelector<HTMLElement>("[data-marker]")?.offsetWidth ?? 0) * 1.25;
      if (!(base > 0) || !(available > 0)) return;
      ctx.font = `${textStyle.fontWeight} ${base}px ${textStyle.fontFamily}`;
      const spacing = parseFloat(textStyle.letterSpacing) || 0;
      const measure = (word: string) =>
        ctx.measureText(word).width + spacing * Array.from(word).length;
      const longest = value
        .split(SEPARATORS)
        .reduce((a, b) => (measure(b) > measure(a) ? b : a), "");
      let widest = measure(longest);
      const halves = (base * available) / widest < COMFORT_PX ? bestHyphenation(longest) : null;
      setBroken(halves ? longest : null);
      if (halves) {
        widest = Math.max(
          ...value
            .split(SEPARATORS)
            .map((word) =>
              word === longest
                ? Math.max(measure(`${halves[0]}-`), measure(halves[1]))
                : measure(word),
            ),
        );
      }
      if (widest > available) {
        const fitted = Math.max(MIN_FIT_PX, Math.floor(((base * available) / widest) * 2) / 2);
        text.style.fontSize = `${fitted}px`;
      }
    };
    fit();
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(fit);
    };
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(schedule) : null;
    observer?.observe(button);
    let alive = true;
    document.fonts?.ready.then(() => {
      if (alive) schedule();
    });
    return () => {
      alive = false;
      observer?.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value, buttonRef, textRef]);
  return broken;
}

/** The label, with one overlong word split. The hyphen is drawn by CSS, so the
 *  text itself stays the word that was printed on the card. */
function Label({ value, broken }: { value: string; broken: string | null }) {
  const halves = broken ? bestHyphenation(broken) : null;
  if (!broken || !halves) return <>{value}</>;
  const at = value.indexOf(broken);
  return (
    <>
      {value.slice(0, at)}
      <span className="fw-hyphen">{halves[0]}</span>
      <br />
      {halves[1]}
      {value.slice(at + broken.length)}
    </>
  );
}

/** Cards are laid by hand: a tiny angle that is stable for each word. */
function restingAngle(value: string): number {
  let hash = 0;
  for (const ch of value) hash = (hash * 31 + (ch.codePointAt(0) ?? 0)) % 997;
  return ((hash % 13) - 6) / 10;
}

interface Props {
  value: string;
  state: "idle" | "selected" | "solved";
  solvedColorIndex?: number;
  solvedIndex?: number;
  dealIndex?: number;
  disabled?: boolean;
  onClick: () => void;
  solvedAria?: string;
  isWobbling?: boolean;
  /** Warmed by the Fox's gift (see `src/styles/ember.css`). */
  isWarm?: boolean;
  wobblePhase?: number;
}

export function Card({
  value,
  state,
  solvedColorIndex = 0,
  solvedIndex = 0,
  dealIndex,
  disabled,
  onClick,
  solvedAria,
  isWobbling,
  isWarm = false,
  wobblePhase = 0,
}: Props) {
  const glyphCount = Array.from(value).length;
  const isSingleToken = !/\s/u.test(value);
  const textSize =
    (isSingleToken && glyphCount > 15) || glyphCount > 18
      ? "text-[10px] sm:text-[13px]"
      : glyphCount > 13
        ? "text-[11px] sm:text-[14px]"
        : "text-[13px] sm:text-[16px]";
  const base = `relative w-full h-[64px] min-h-[48px] max-[340px]:h-[56px] sm:h-[90px] lg:h-[100px] flex items-center justify-center text-center px-1.5 py-2 sm:px-2 rounded-lg font-bold ${textSize} leading-[1.08] select-none will-change-transform overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface touch-manipulation`;

  const ref = useRef<HTMLButtonElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const broken = useFitLongestWord(value, ref, textRef);
  const [isPressed, setIsPressed] = useState(false);
  // The deal animation must let go afterwards, or it would keep overriding the
  // tilt / lift transform and replay whenever another animation ends.
  const [dealt, setDealt] = useState(false);

  // High-performance direct CSS transform parallax with S-curve damping
  const targetTilt = useRef({ x: 0, y: 0 });
  const currentTilt = useRef({ x: 0, y: 0 });
  const targetGlare = useRef({ x: 50, y: 50, opacity: 0 });
  const currentGlare = useRef({ x: 50, y: 50, opacity: 0 });
  const rafId = useRef<number | null>(null);
  const isAnimating = useRef(false);
  const reducedMotion = useRef(false);

  const lastFrame = useRef(0);

  const updateFrame = useCallback((now: number) => {
    if (!ref.current) {
      isAnimating.current = false;
      return;
    }

    // S-curve smooth damping: s(t) = t * t * (3 - 2 * t)
    const dx = targetTilt.current.x - currentTilt.current.x;
    const dy = targetTilt.current.y - currentTilt.current.y;
    const dgX = targetGlare.current.x - currentGlare.current.x;
    const dgY = targetGlare.current.y - currentGlare.current.y;
    const dgOp = targetGlare.current.opacity - currentGlare.current.opacity;

    // Custom S-curve velocity modulation
    const dist = Math.sqrt(dx * dx + dy * dy);
    const normalizedDist = Math.min(1, dist / 16);
    const perFrame = 0.18 + 0.1 * (normalizedDist * normalizedDist * (3 - 2 * normalizedDist));
    // Damping is tuned at 60 fps; scale by elapsed time so slow devices settle
    // just as fast instead of trailing behind the pointer.
    const frames = lastFrame.current ? Math.min(6, (now - lastFrame.current) / (1000 / 60)) : 1;
    lastFrame.current = now;
    const easeFactor = 1 - (1 - perFrame) ** frames;

    currentTilt.current.x += dx * easeFactor;
    currentTilt.current.y += dy * easeFactor;
    currentGlare.current.x += (targetGlare.current.x - currentGlare.current.x) * easeFactor;
    currentGlare.current.y += (targetGlare.current.y - currentGlare.current.y) * easeFactor;
    currentGlare.current.opacity += dgOp * (1 - 0.8 ** frames);

    const el = ref.current;
    el.dataset.tilting = "true";
    el.style.setProperty("--tilt-x", `${currentTilt.current.x.toFixed(2)}deg`);
    el.style.setProperty("--tilt-y", `${currentTilt.current.y.toFixed(2)}deg`);
    el.style.setProperty("--glare-x", `${currentGlare.current.x.toFixed(1)}%`);
    el.style.setProperty("--glare-y", `${currentGlare.current.y.toFixed(1)}%`);
    el.style.setProperty("--glare-opacity", currentGlare.current.opacity.toFixed(3));

    const settled =
      Math.abs(dx) < 0.05 &&
      Math.abs(dy) < 0.05 &&
      Math.abs(dgX) < 0.1 &&
      Math.abs(dgY) < 0.1 &&
      Math.abs(dgOp) < 0.01;

    if (!settled) {
      rafId.current = requestAnimationFrame(updateFrame);
    } else {
      isAnimating.current = false;
      rafId.current = null;
      if (
        Math.abs(targetTilt.current.x) < 0.05 &&
        Math.abs(targetTilt.current.y) < 0.05 &&
        targetGlare.current.opacity === 0
      ) {
        el.style.setProperty("--tilt-x", "0deg");
        el.style.setProperty("--tilt-y", "0deg");
        el.style.setProperty("--glare-opacity", "0");
        delete el.dataset.tilting;
      }
    }
  }, []);

  const resetMotion = useCallback(() => {
    if (rafId.current !== null) cancelAnimationFrame(rafId.current);
    rafId.current = null;
    isAnimating.current = false;
    targetTilt.current = { x: 0, y: 0 };
    currentTilt.current = { x: 0, y: 0 };
    targetGlare.current = { x: 50, y: 50, opacity: 0 };
    currentGlare.current = { x: 50, y: 50, opacity: 0 };
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--tilt-x", "0deg");
    el.style.setProperty("--tilt-y", "0deg");
    el.style.setProperty("--glare-x", "50%");
    el.style.setProperty("--glare-y", "50%");
    el.style.setProperty("--glare-opacity", "0");
    delete el.dataset.tilting;
  }, []);

  const startAnimation = useCallback(() => {
    if (reducedMotion.current || document.hidden) return;
    if (!isAnimating.current) {
      isAnimating.current = true;
      lastFrame.current = 0;
      rafId.current = requestAnimationFrame(updateFrame);
    }
  }, [updateFrame]);

  // Clean teardown invariant: always cancel rAF on unmount
  useEffect(() => {
    const media =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;
    const syncReducedMotion = () => {
      reducedMotion.current = media?.matches ?? false;
      if (reducedMotion.current) resetMotion();
    };
    syncReducedMotion();
    const stopWhenHidden = () => {
      if (!document.hidden) return;
      resetMotion();
    };
    media?.addEventListener("change", syncReducedMotion);
    document.addEventListener("visibilitychange", stopWhenHidden);
    return () => {
      resetMotion();
      media?.removeEventListener("change", syncReducedMotion);
      document.removeEventListener("visibilitychange", stopWhenHidden);
    };
  }, [resetMotion]);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      if (disabled || state === "solved") return;
      if (reducedMotion.current) return;
      const rect = ref.current?.getBoundingClientRect();
      if (!rect) return;

      const normX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const normY = ((e.clientY - rect.top) / rect.height) * 2 - 1;

      // Flatten out towards the rim: a card that tilts away from a pointer
      // resting on its edge would leave and re-enter hover forever.
      const reach = 8.5 * (1 - Math.min(1, Math.max(Math.abs(normX), Math.abs(normY))) ** 4);
      targetTilt.current = { x: -normY * reach, y: normX * reach };
      targetGlare.current = {
        x: ((e.clientX - rect.left) / rect.width) * 100,
        y: ((e.clientY - rect.top) / rect.height) * 100,
        opacity: 0.35,
      };

      startAnimation();
    },
    [disabled, state, startAnimation],
  );

  const handlePointerLeave = useCallback(() => {
    if (state === "solved") return;
    targetTilt.current = { x: 0, y: 0 };
    targetGlare.current = { x: 50, y: 50, opacity: 0 };
    setIsPressed(false);
    startAnimation();
  }, [state, startAnimation]);

  const handlePointerDown = useCallback(() => {
    if (disabled || state === "solved") return;
    setIsPressed(true);
  }, [disabled, state]);

  const handlePointerUp = useCallback(() => {
    setIsPressed(false);
  }, []);

  let variant: string;
  let motion: string = MOTION_CLASS.baseTransition;
  if (state === "solved") {
    variant = `${SOLVED_COLOR_CLASSES[solvedColorIndex % SOLVED_COLOR_CLASSES.length]} ${SOLVED_CARD_DEPTH_CLASSES[solvedColorIndex % SOLVED_CARD_DEPTH_CLASSES.length]} ${MOTION_CLASS.cardFlip} ${MOTION_CLASS.solvedPop}`;
    motion = "";
  } else if (state === "selected") {
    variant = `bg-paperHi text-ink border-2 border-accent shadow-paperSelected`;
  } else {
    variant =
      "bg-paper text-ink border border-paperBorder shadow-paperRest hover:shadow-paperHover";
  }

  const wobbleClass = isWobbling ? "fw-tension-wobble" : "";
  const classes = `fw-card ${base} ${motion} ${variant} ${wobbleClass}${isWarm ? " fw-warm" : ""}${disabled ? " pointer-events-none" : ""}`;
  const marker =
    state === "solved"
      ? SOLVED_GROUP_MARKERS[solvedColorIndex % SOLVED_GROUP_MARKERS.length]
      : null;

  const ariaLabel = state === "solved" ? (solvedAria ?? `${value} - solved`) : value;

  const style: CSSProperties = {
    ...(state === "selected" ? { "--lift": "-2px" } : {}),
    ...(state === "solved" ? ({ "--flip-delay": solvedIndex } as CSSProperties) : {}),
    ...(dealIndex !== undefined && !dealt ? { animationDelay: `${dealIndex * 25}ms` } : {}),
    ...(isWobbling ? { animationDelay: `${wobblePhase * 55}ms` } : {}),
    "--rot": `${restingAngle(value)}deg`,
  } as CSSProperties;

  const letterpress = state === "solved" ? "fw-letterpress-dark" : "fw-letterpress-paper";

  return (
    <button
      ref={ref}
      data-key={value}
      data-state={state}
      data-pressed={isPressed}
      type="button"
      className={`${classes} ${dealIndex !== undefined && !dealt ? "fw-deal" : ""}`}
      onAnimationEnd={(e) => {
        if (e.animationName === "fw-deal") setDealt(true);
      }}
      style={style}
      aria-pressed={state === "selected"}
      aria-label={ariaLabel}
      onClick={onClick}
      disabled={disabled}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerLeave}
    >
      {state === "selected" && <FoldedCorner />}
      {state === "selected" && <span className="fw-sheen-glare" aria-hidden="true" />}
      <span
        ref={textRef}
        className={`hyphens-manual [overflow-wrap:anywhere] max-w-full relative z-10 tracking-tight ${letterpress}`}
      >
        {marker && (
          <span data-marker className="mr-0.5 text-xs opacity-90" aria-hidden="true">
            {marker}
          </span>
        )}
        <Label value={value} broken={broken} />
      </span>
    </button>
  );
}
