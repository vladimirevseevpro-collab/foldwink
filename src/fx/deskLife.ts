/**
 * Object Name : deskLife
 * Description : Small motion behind the board: sparks, leaves, dust, silk
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 01.01.2027
 * Purpose:
 * Every room gets one thing that moves now and then. Paths are worked out once
 * per particle and handed to the browser's compositor, so an idle desk runs no
 * script between two particles. Nothing moves with reduced motion or in a
 * hidden tab.
 */
import { canRenderPaper } from "../components/progression/paperStage";
import { swayDesk } from "./deskLight";

const between = (from: number, to: number) => from + Math.random() * (to - from);
const pick = <T>(from: readonly T[]): T => from[Math.floor(Math.random() * from.length)];

/** One scene keeps itself going until it is stopped. */
type Scene = (layer: HTMLElement, host: HTMLElement) => () => void;

function add(layer: HTMLElement, css: string, html = ""): HTMLElement {
  const element = document.createElement("span");
  element.style.cssText = `position:absolute;left:0;top:0;opacity:0;${css}`;
  element.innerHTML = html;
  layer.append(element);
  return element;
}

/** Calls `act` again and again; it answers with the pause in ms until the next time. */
function repeat(first: number, act: () => number): () => void {
  let timer = window.setTimeout(function next() {
    timer = window.setTimeout(next, act());
  }, first);
  return () => window.clearTimeout(timer);
}

// ---------------------------------------------------------------- by the fire

/** The way of one spark: thrown up, slowed by the air, carried about by the draught. */
export function sparkPath(x: number, y: number, throwX: number, seconds: number): Keyframe[] {
  const steps = 16;
  const dt = seconds / steps;
  const curl = between(0, 6.28);
  const turn = between(1.6, 3.4);
  let vx = throwX;
  let vy = -between(150, 300);
  const frames: Keyframe[] = [];
  for (let i = 0; i <= steps; i++) {
    const age = i / steps;
    const speed = Math.hypot(vx, vy);
    const heading = Math.atan2(vy, vx) + Math.PI / 2;
    const size = 1 - age * 0.55;
    const glow = i === 0 || i === steps ? 0 : (1 - age ** 2) * between(0.7, 1);
    frames.push({
      transform: `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${heading.toFixed(2)}rad) scale(${size.toFixed(2)},${(size * (1 + speed / 130)).toFixed(2)})`,
      opacity: glow.toFixed(2),
    });
    x += vx * dt;
    y += vy * dt;
    vx += (Math.sin(curl + age * seconds * turn) * 120 - vx * 1.1) * dt;
    vy += (-62 - vy) * 1.1 * dt;
  }
  return frames;
}

const SPARK =
  "width:9px;height:9px;margin:-4px;border-radius:50%;" +
  "background:radial-gradient(#fff3c4,#ffb04a 26%,rgba(255,92,20,.55) 48%,transparent 72%);";

const fire: Scene = (layer, host) => {
  const spark = (x: number, y: number, throwX: number) => {
    const seconds = between(1.5, 3.6);
    const element = add(layer, SPARK);
    element.animate(sparkPath(x, y, throwX, seconds), seconds * 1000).onfinish = () =>
      element.remove();
  };
  const spot = () => {
    const coals = host.querySelector(".fw-desk-foot")?.getBoundingClientRect();
    return {
      x: between(0.04, 0.96) * host.clientWidth,
      y: coals ? coals.top + coals.height * between(0.55, 0.8) : host.clientHeight - 30,
    };
  };
  const single = repeat(400, () => {
    const { x, y } = spot();
    spark(x, y, between(-50, 50));
    return between(260, 1300);
  });
  // A coal cracks and throws a handful at once.
  const crack = repeat(2600, () => {
    const { x, y } = spot();
    for (let i = 0; i < between(6, 11); i++) spark(x, y, between(-150, 150));
    return between(5000, 11000);
  });
  return () => {
    single();
    crack();
  };
};

// ---------------------------------------------------------------- wooden desk

/** Half outlines of a birch, a willow and a beech leaf, folded along the middle. */
const LEAVES = [
  "M0-30C9-24 20-10 17 6 14 17 6 21 0 23Z",
  "M0-34C6-24 10-8 8 8 6 18 3 22 0 24Z",
  "M0-28C4-25 10-22 11-16L16-13C18-7 16-4 18 2L14 7C13 14 7 19 0 22Z",
];
/** Light and dark half: ochre, rust, olive. */
const TINTS = [
  ["#dba24a", "#b97a2c"],
  ["#c9683c", "#9c4526"],
  ["#a8a358", "#7f7b3c"],
  ["#d9bb72", "#b08f45"],
];

function leafMarkup(half: string, light: string, dark: string): string {
  const veins = "M0-14 9-20M0-5 12-12M0 4 11-2M0 12 8 7";
  return `<svg width="48" height="68" viewBox="-24 -35 48 70" style="display:block"><path d="${half}" fill="${dark}"/><path d="${half}" fill="${light}" transform="scale(-1 1)"/><path d="${veins}M0-14-9-20M0-5-12-12M0 4-11-2M0 12-8 7" stroke="#3b210c" stroke-opacity=".22" fill="none"/><path d="M0-31V31" stroke="${dark}" stroke-width="1.6" stroke-linecap="round"/></svg>`;
}

interface Flight {
  leaf: Keyframe[];
  shadow: Keyframe[];
}

/**
 * Falls in wide swings, lies still for a while, then a draught pushes it off the
 * table. The shadow lies further away the higher the leaf is.
 */
export function leafFlight(
  from: { x: number; y: number },
  to: { x: number; y: number },
  away: number,
  size: number,
  times: { fall: number; rest: number; leave: number },
): Flight {
  const total = times.fall + times.rest + times.leave;
  const leaf: Keyframe[] = [];
  const shadow: Keyframe[] = [];
  const start = between(-180, 180);
  const spin = pick([-1, 1]) * between(70, 200);
  const phase = between(0, 6.28);
  const put = (
    seconds: number,
    at: { x: number; y: number; high: number; angle: number; tip: number; show: number },
  ) => {
    const { x, y, high, angle, tip, show } = at;
    const turned = `rotate(${angle.toFixed(1)}deg) rotateX(${tip.toFixed(1)}deg) rotateY(${(tip * 0.7).toFixed(1)}deg)`;
    const offset = Math.min(1, seconds / total);
    leaf.push({
      offset,
      opacity: show,
      transform: `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) ${turned} scale(${(size * (1 + high * 0.45)).toFixed(3)})`,
    });
    shadow.push({
      offset,
      opacity: show * (0.5 - high * 0.34),
      transform: `translate(${(x + 3 + high * 46).toFixed(1)}px,${(y + 4 + high * 70).toFixed(1)}px) ${turned} scale(${(size * (1 + high * 0.6)).toFixed(3)})`,
    });
  };
  const steps = 24;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const high = (1 - t) ** 1.15;
    const swing = Math.sin(phase + t * 11) * high;
    const along = 1 - (1 - t) ** 1.6;
    put(t * times.fall, {
      x: from.x + (to.x - from.x) * along + swing * 62,
      y: from.y + (to.y - from.y) * along - Math.abs(swing) * 24,
      high,
      angle: start + spin * along + swing * 26,
      tip: Math.cos(phase + t * 11) * 58 * Math.min(1, high * 2.2),
      show: i === 0 ? 0 : 1,
    });
  }
  const angle = start + spin;
  const rest = { x: to.x, y: to.y, high: 0, angle, tip: 0, show: 1 };
  put(times.fall + times.rest, rest);
  for (let i = 1; i <= 8; i++) {
    const t = i / 8;
    put(times.fall + times.rest + t * times.leave, {
      x: to.x + away * t ** 2.2,
      y: to.y - Math.sin(t * 3) * 22,
      high: Math.sin(t * Math.PI) * 0.16,
      angle: angle + Math.sign(away) * 150 * t ** 1.7,
      tip: Math.sin(t * 9) * 34 * t,
      show: i === 8 ? 0 : 1,
    });
  }
  return { leaf, shadow };
}

const leaves: Scene = (layer, host) => {
  let flying = 0;
  const free = () => {
    const { clientWidth: w, clientHeight: h } = host;
    const taken = [...host.querySelectorAll(".fw-desk-prop")].map((prop) =>
      prop.getBoundingClientRect(),
    );
    // Beside the sheet where there is room, near the edges on a phone.
    const band = w > 900 ? 0.17 : 0.3;
    for (let tries = 0; tries < 12; tries++) {
      const side = between(0.03, band);
      const x = (Math.random() < 0.5 ? side : 1 - side) * w;
      const y = between(w > 900 ? 0.2 : 0.34, 0.92) * h;
      const blocked = taken.some(
        (box) =>
          box.width > 0 &&
          x > box.left - 30 &&
          x < box.right + 30 &&
          y > box.top - 30 &&
          y < box.bottom + 30,
      );
      // Never under words, pictures or buttons.
      const covered = [-26, 0, 26].some((off) =>
        document
          .elementFromPoint(x + off, y)
          ?.closest("button, a, p, h1, h2, img, svg, canvas, article, [role]"),
      );
      if (!blocked && !covered) return { x, y };
    }
    return null;
  };
  return repeat(1500, () => {
    const to = flying < 3 ? free() : null;
    if (to) {
      flying++;
      const left = to.x < host.clientWidth / 2;
      // From its own side, so it does not cross the words in the middle.
      const from = {
        x: left ? -70 : host.clientWidth + 70,
        y: to.y - between(170, 330),
      };
      const times = { fall: between(6, 8.5), rest: between(7, 14), leave: 3 };
      const away = left ? -to.x - 90 : host.clientWidth - to.x + 90;
      const size = between(0.62, 0.95) * (host.clientWidth > 900 ? 1.1 : 0.85);
      const half = pick(LEAVES);
      const [light, dark] = pick(TINTS);
      const flight = leafFlight(from, to, away, size, times);
      const box = "margin:-34px 0 0 -24px;";
      const shadow = add(layer, `${box}filter:blur(4px);`, leafMarkup(half, "#000", "#000"));
      const leaf = add(layer, box, leafMarkup(half, light, dark));
      const ms = (times.fall + times.rest + times.leave) * 1000;
      shadow.animate(flight.shadow, ms);
      leaf.animate(flight.leaf, ms).onfinish = () => {
        flying--;
        shadow.remove();
        leaf.remove();
      };
    }
    return between(4500, 9000);
  });
};

// ---------------------------------------------------------------- chalkboard

/** Chalk dust sinks through the lamp light. */
const dust: Scene = (layer, host) =>
  repeat(200, () => {
    const x = between(0.08, 0.92) * host.clientWidth;
    const y = between(-0.05, 0.55) * host.clientHeight;
    const drift = between(-50, 50);
    const size = between(1.5, 3.6).toFixed(1);
    const element = add(
      layer,
      `width:${size}px;height:${size}px;border-radius:50%;background:#f4f4ea;`,
    );
    const at = (t: number, opacity: number) => ({
      opacity,
      transform: `translate(${(x + drift * t + Math.sin(t * 7 + x) * 12).toFixed(1)}px,${(y + 230 * t).toFixed(1)}px)`,
    });
    element.animate(
      [at(0, 0), at(0.2, 0.34), at(0.4, 0.5), at(0.6, 0.3), at(0.8, 0.42), at(1, 0)],
      between(8000, 14000),
    ).onfinish = () => element.remove();
    return between(500, 1000);
  });

// ---------------------------------------------------------------- silk

/** A slow breath under the cloth; only where a graphics chip draws it. */
const silk: Scene = () => {
  if (!canRenderPaper()) return () => undefined;
  let seconds = 0;
  const timer = window.setInterval(() => {
    seconds += 1 / 20;
    swayDesk(seconds);
  }, 1000 / 20);
  return () => window.clearInterval(timer);
};

const SCENES: Record<string, Scene | undefined> = {
  hearth: fire,
  walnut: leaves,
  chalk: dust,
  silk,
};

/** Brings the desk to life. Returns the cleanup function. */
export function startDeskLife(host: HTMLElement): () => void {
  const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  const layer = document.createElement("div");
  layer.style.cssText =
    "position:absolute;inset:0;overflow:hidden;pointer-events:none;perspective:900px";
  layer.dataset.testid = "desk-life";
  host.append(layer);
  let stop: (() => void) | undefined;
  const sync = () => {
    stop?.();
    stop = undefined;
    layer.replaceChildren();
    if (calm?.matches || document.hidden) return;
    stop = SCENES[document.documentElement.dataset.theme ?? "walnut"]?.(layer, host);
  };
  const themes = new MutationObserver(sync);
  themes.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  document.addEventListener("visibilitychange", sync);
  calm?.addEventListener?.("change", sync);
  sync();
  return () => {
    stop?.();
    themes.disconnect();
    document.removeEventListener("visibilitychange", sync);
    calm?.removeEventListener?.("change", sync);
    layer.remove();
  };
}
