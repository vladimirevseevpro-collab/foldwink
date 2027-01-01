import { type ReactNode, useCallback, useLayoutEffect, useRef } from "react";
import { MOTION_CLASS } from "../styles/motion";
import { cellAt, type Cell } from "../utils/gridHit";

/** Half the gap between cards, with a little to spare. */
const TAP_REACH_PX = 6;

/** Where a card lies on the mat. Unlike its client rect this ignores the deal,
 *  tilt and lift transforms and the page scroll. */
function cellOf(node: HTMLElement): Cell {
  return {
    left: node.offsetLeft,
    top: node.offsetTop,
    width: node.offsetWidth,
    height: node.offsetHeight,
  };
}

interface Props {
  children: ReactNode;
  shake?: boolean;
  label: string;
  /** Transient ring on the board mat (correct / wrong / one-away feedback). */
  flashClass?: string;
}

/**
 * 4x4 puzzle grid with arrow-key navigation.
 *
 * Children are expected to be 16 card buttons. Arrow keys move focus
 * between them in a 4-column layout. Focus wraps at edges.
 */
export function Grid({ children, shake, label, flashClass = "" }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const prevRectsRef = useRef<Map<string, Cell>>(new Map());

  // Reduced-motion-safe FLIP glide via Web Animations API so card reorder on
  // solve/shuffle moves smoothly without mutating Card.tsx tilt transforms.
  useLayoutEffect(() => {
    const grid = ref.current;
    if (!grid) return;

    const nodes = Array.from(grid.querySelectorAll<HTMLElement>("[data-key]"));
    const nextRects = new Map<string, Cell>();
    for (const node of nodes) {
      const key = node.getAttribute("data-key");
      if (key) nextRects.set(key, cellOf(node));
    }

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (!reducedMotion && prevRectsRef.current.size > 0) {
      for (const node of nodes) {
        const key = node.getAttribute("data-key");
        if (!key || node.getAttribute("data-state") === "solved") continue;
        const prev = prevRectsRef.current.get(key);
        const next = nextRects.get(key);
        if (!prev || !next || typeof node.animate !== "function") continue;
        const dx = prev.left - next.left;
        const dy = prev.top - next.top;
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
          node.animate(
            [
              { transform: `translate3d(${dx}px, ${dy}px, 0)` },
              { transform: "translate3d(0, 0, 0)" },
            ],
            {
              duration: 260,
              easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
            },
          );
        }
      }
    }

    prevRectsRef.current = nextRects;
  });

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLDivElement>) => {
    const grid = ref.current;
    if (!grid) return;
    const buttons = Array.from(grid.querySelectorAll<HTMLElement>("button"));
    const idx = buttons.indexOf(document.activeElement as HTMLElement);
    if (idx === -1) return;

    const len = buttons.length;
    let step: number | null = null;

    if (e.key === "ArrowRight") step = 1;
    else if (e.key === "ArrowLeft") step = -1;
    else if (e.key === "ArrowDown") step = 4;
    else if (e.key === "ArrowUp") step = -4;

    if (step === null) return;
    e.preventDefault();

    // Solved cards are deliberately disabled. Keep the 4x4 spatial move,
    // but continue in the same direction until a playable card is found.
    for (let attempts = 0, target = idx; attempts < len; attempts += 1) {
      target = (target + step + len) % len;
      const button = buttons[target];
      if (button && !button.hasAttribute("disabled")) {
        button.focus();
        return;
      }
    }
  }, []);

  // A press near a card's rim can tilt the rim away before the finger lifts, and
  // the browser then sends the click to the mat. Hand it to the card it was for.
  const pressedAt = useRef<number>(-1);
  const cardAt = (e: React.MouseEvent<HTMLDivElement>): [HTMLElement[], number] => {
    const grid = e.currentTarget;
    const rect = grid.getBoundingClientRect();
    const cards = Array.from(grid.querySelectorAll<HTMLElement>("[data-key]"));
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    return [cards, cellAt(cards.map(cellOf), x, y, TAP_REACH_PX)];
  };
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    pressedAt.current = cardAt(e)[1];
  };
  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    const [cards, index] = cardAt(e);
    if (index !== -1 && index === pressedAt.current) cards[index].click();
  };

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    ref.current.style.setProperty("--mouse-x", `${x}px`);
    ref.current.style.setProperty("--mouse-y", `${y}px`);
  }, []);

  const classes = `relative grid grid-cols-4 gap-2 sm:gap-2.5 w-full max-w-[760px] mx-auto fw-grid-glow ${
    shake ? MOTION_CLASS.shake : ""
  }`;

  return (
    <div
      className={`relative mx-auto w-full max-w-[760px] rounded-2xl p-2.5 sm:p-4 transition-shadow fw-mat fw-mat-lift ${flashClass}`}
    >
      <div
        className="pointer-events-none absolute inset-1.5 sm:inset-2.5 rounded-xl fw-mat-stitch"
        aria-hidden="true"
      />
      <div
        ref={ref}
        className={classes}
        role="grid"
        aria-label={label}
        onKeyDown={handleKeyDown}
        onPointerDown={handlePointerDown}
        onClick={handleClick}
        onMouseMove={handleMouseMove}
      >
        {children}
      </div>
    </div>
  );
}
