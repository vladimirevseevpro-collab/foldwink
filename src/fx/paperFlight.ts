/**
 * Object Name : paperFlight
 * Description : Shows real folded paper above the board and over the result
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 02.01.2027
 * Purpose:
 * Hosts the paper stage on canvases that live only as long as one flight. Every
 * solved group gets its own small canvas that travels with the figure, so a
 * quick next answer never cuts the previous bird short.
 */
import { deskAccent } from "../components/progression/paperStage";
import type { Motif } from "../figures/motifs";
import { BOARD, boardFlight, FLOCK_S } from "../popup/flight";
import type { Stage } from "../popup/stage";

type Rgb = readonly [number, number, number];

/** sRGB bytes → the linear light the stage paints with. */
export const paperTint = (color: Rgb) =>
  color.map((c) => (c / 255) ** 1.25) as [number, number, number];

/** Size of the picture that carries one figure, and the sheet inside it (its diagonal). */
export const flightSize = (width: number) => Math.min(350, 205 + width / 6);
export const SHEET_SHARE = 0.545;

const canvasFor = (host: HTMLElement, width: number, height: number, ratio: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, {
    position: "fixed",
    left: "0",
    top: "0",
    width: `${width}px`,
    height: `${height}px`,
    pointerEvents: "none",
  });
  host.append(canvas);
  return canvas;
};

/** Calls `draw` with the seconds since the start until `length` is over. */
function play(
  canvas: HTMLCanvasElement,
  startAt: number,
  length: number,
  draw: (time: number, ctx: CanvasRenderingContext2D) => void,
): () => void {
  const ctx = canvas.getContext("2d");
  let frame = 0;
  const stop = () => {
    cancelAnimationFrame(frame);
    canvas.remove();
  };
  const render = (now: number) => {
    const time = (now - startAt) / 1000;
    if (!ctx || time >= length || document.hidden) return stop();
    draw(Math.max(0, time), ctx);
    frame = requestAnimationFrame(render);
  };
  frame = requestAnimationFrame(render);
  return stop;
}

/** The sheet of a solved group at `target`: folds itself and leaves the screen. */
export function playBoardFlight(
  stage: Stage,
  host: HTMLElement,
  target: { x: number; y: number },
  startAt: number,
  motif: Motif,
  color: Rgb,
): () => void {
  const { innerWidth: width, innerHeight: height } = window;
  const size = flightSize(width);
  const canvas = canvasFor(host, size, size, Math.min(2, window.devicePixelRatio || 1));
  canvas.style.zIndex = "32";
  const side = target.x > width / 2 ? -1 : 1;
  const accent = deskAccent();
  const tint = paperTint(color);
  return play(canvas, startAt, BOARD.end, (time, ctx) => {
    const pose = boardFlight(time, side, width, Math.max(target.y + size, height * 0.6));
    const x = target.x + pose.x - size / 2;
    const y = target.y + pose.y - size / 2;
    canvas.style.transform = `translate(${x}px, ${y}px)`;
    canvas.style.opacity = String(pose.fade);
    stage.draw(ctx, { kind: "desk", time, look: 0, joy: 0, pose, motif, color: tint }, accent);
  });
}

/** Paper cranes in the colours of the four groups climb past the result. */
export function playFlock(stage: Stage, host: HTMLElement, colors: readonly Rgb[]): () => void {
  const { innerWidth: width, innerHeight: height } = window;
  const ratio = Math.min(
    1.5,
    window.devicePixelRatio || 1,
    Math.sqrt(1_800_000 / (width * height)),
  );
  const canvas = canvasFor(host, width, height, ratio);
  canvas.style.zIndex = "30";
  const accent = deskAccent();
  const tints = colors.map(paperTint);
  const count = width < 640 ? 8 : 12;
  return play(canvas, performance.now(), FLOCK_S, (time, ctx) =>
    stage.draw(ctx, { kind: "flock", time, look: 0, joy: 0, count, colors: tints }, accent),
  );
}
