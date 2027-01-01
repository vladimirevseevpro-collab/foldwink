/**
 * Object Name : postcardFilm
 * Description : Short film of the player's pop-up book, recorded after a win
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 01.01.2027
 * Purpose:
 * A living postcard to share: the book opens, the result lands on a sheet of
 * paper in time with the puzzle's own tune, the crane flutters, the fox winks.
 * It shows nothing that gives the puzzle away. Everything is recorded on the
 * device by the browser; where that is impossible the picture stays.
 */
import type { LivingFigure } from "../figures/bookFigures";
import { birdPose } from "../popup/growth";
import type { Stage } from "../popup/stage";
import { COMPANION_FORMS } from "../progression/companion";
import { loadTheme } from "../styles/themes";
import {
  drawDesk,
  drawMiniBoard,
  drawSheet,
  drawWax,
  drawWordmark,
  formatDuration,
  getShareCardPalette,
  loadCardImages,
  HAND,
  INK,
  SEPIA,
  SERIF,
  FONT_STACK,
  fitFont,
  type ShareCardOptions,
} from "./shareCard";

export const FILM_WIDTH = 720;
export const FILM_HEIGHT = 900;
const FILM_SECONDS = 7.4;
/** About thirty pictures a second, also on fast screens. */
const FRAME_MS = 30;
/** The scene is laid out on the same width as the picture postcard. */
const SCALE = FILM_WIDTH / 1080;
const SHEET = { width: 860, height: 360, x: 110, y: 918 };
const BOOK = { width: 720, height: 470, y: 178 };
/** When the music starts, and how far apart the four colours land on it. */
const MUSIC_AT = 1;
const ROW_EVERY = 1.08;
const SEAL_AT = MUSIC_AT + 4 * ROW_EVERY;

/** H.264 first: messengers and phones play it everywhere. */
const FORMATS = [
  "video/mp4;codecs=avc1.42E01F,mp4a.40.2",
  "video/mp4;codecs=avc1.42E01F,opus",
  "video/webm;codecs=vp9,opus",
  "video/mp4",
  "video/webm",
];

/** The film format of this browser, or null where it cannot record. */
export function filmFormat(): string | null {
  if (
    typeof MediaRecorder === "undefined" ||
    typeof HTMLCanvasElement.prototype.captureStream !== "function"
  )
    return null;
  return FORMATS.find((type) => MediaRecorder.isTypeSupported(type)) ?? null;
}

export interface FilmScene {
  card: ShareCardOptions;
  folds: number;
  /** Read for every frame, because they may arrive late. */
  readonly figures: readonly LivingFigure[];
}

export interface FilmMusic {
  stream: MediaStream;
  start: () => void;
  stop: () => void;
}

const settle = (t: number) => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);

/** Paints the film at any second. */
export async function filmPainter(stage: Stage, scene: FilmScene) {
  const { card, folds } = scene;
  const images = await loadCardImages(card.theme);
  const palette = getShareCardPalette(card.theme ?? loadTheme());
  const sheetOf = (canvas: HTMLCanvasElement, width: number, height: number) => {
    canvas.width = Math.round(width * SCALE);
    canvas.height = Math.round(height * SCALE);
    const ctx = canvas.getContext("2d")!;
    ctx.scale(SCALE, SCALE);
    return ctx;
  };

  const desk = document.createElement("canvas");
  const back = sheetOf(desk, 1080, 1350);
  drawDesk(back, palette, 1350, images.desk);
  back.textAlign = "center";
  back.fillStyle = "#fff6e4";
  back.shadowColor = "rgba(0, 0, 0, 0.55)";
  back.shadowBlur = 18;
  back.shadowOffsetY = 5;
  const headline = card.labels?.solved ?? "Solved";
  const size = fitFont(back, headline, 940, 124, 60, 800, SERIF);
  back.fillText(headline, 540, 96 + size * 0.4);
  if (card.archetype) {
    fitFont(back, card.archetype, 900, 54, 32, 400, HAND);
    back.fillStyle = "#f6dfba";
    back.fillText(card.archetype, 540, 224);
  }

  // The sheet changes five times only, so each state is drawn once.
  const margin = 70;
  const sheet = document.createElement("canvas");
  let landed = -1;
  const drawResult = (rows: number) => {
    if (rows === landed) return;
    landed = rows;
    const ctx = sheetOf(sheet, SHEET.width + margin * 2, SHEET.height + margin * 2);
    ctx.translate(margin, margin);
    drawSheet(ctx, SHEET.width, SHEET.height, images.washi);
    const solved = card.groupOrder.filter((id) => card.solvedGroupIds.includes(id));
    drawMiniBoard(ctx, { ...card, solvedGroupIds: solved.slice(0, rows) }, 48, 46);
    ctx.fillStyle = INK;
    ctx.textAlign = "left";
    ctx.font = `800 84px ${SERIF}`;
    ctx.fillText(formatDuration(card.durationMs), 530, 118);
    ctx.fillStyle = SEPIA;
    ctx.font = `650 27px ${FONT_STACK}`;
    const mistakes = card.labels?.mistakes ?? "Mistakes";
    ctx.fillText(`${mistakes}: ${card.mistakesUsed}/4`, 534, 166, 280);
    drawWordmark(ctx, palette, 48, 322, 42);
    ctx.fillStyle = SEPIA;
    ctx.font = `650 23px ${FONT_STACK}`;
    ctx.fillText("neural-void.com/foldwink", 250, 320);
  };

  const book = document.createElement("canvas");
  book.width = BOOK.width;
  book.height = BOOK.height;
  const bookCtx = book.getContext("2d")!;
  // Even the first postcard shows a bird, not a half-folded sheet.
  const bird = birdPose(Math.max(folds, COMPANION_FORMS[1].threshold));

  return (ctx: CanvasRenderingContext2D, time: number) => {
    const opening = Math.min(1, time / 1.5);
    const flutter = Math.max(0, 1 - Math.abs(time - SEAL_AT - 0.5) / 0.9);
    stage.draw(bookCtx, {
      kind: "book",
      time,
      look: Math.sin(time * 0.8) * 0.35,
      open: settle(opening),
      zoom: 0.84,
      smooth: true,
      joy: flutter,
      figures: scene.figures,
      bird,
      fox: {
        near: 1,
        asleep: false,
        startled: 0,
        wink: time > SEAL_AT + 0.5 && time < SEAL_AT + 1.3,
      },
    });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(desk, 0, 0);
    ctx.drawImage(book, 0, BOOK.y);

    drawResult(Math.max(0, Math.min(4, Math.floor((time - MUSIC_AT) / ROW_EVERY) + 1)));
    const arrived = settle((time - 0.25) / 0.7);
    ctx.scale(SCALE, SCALE);
    ctx.translate(540, SHEET.y + SHEET.height / 2 + (1 - arrived) * 560);
    ctx.rotate(-0.022 + (1 - arrived) * 0.12);
    ctx.drawImage(
      sheet,
      -SHEET.width / 2 - margin,
      -SHEET.height / 2 - margin,
      SHEET.width + margin * 2,
      SHEET.height + margin * 2,
    );
    if (card.sealId && time > SEAL_AT) {
      const pressed = settle((time - SEAL_AT) / 0.28);
      ctx.globalAlpha = Math.min(1, pressed * 2);
      drawWax(ctx, 338, 84, 168 * (1.5 - pressed * 0.5), card.sealId, card.kintsugiRestored);
      ctx.globalAlpha = 1;
    }
  };
}

/**
 * Plays the film on the canvas and records it. Resolves to null when it was
 * stopped or the browser gave up.
 */
export function recordFilm(
  canvas: HTMLCanvasElement,
  paint: (ctx: CanvasRenderingContext2D, time: number) => void,
  music: FilmMusic | null,
  signal: AbortSignal,
): Promise<Blob | null> {
  const mimeType = filmFormat();
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!mimeType || !ctx || signal.aborted) return Promise.resolve(null);
  canvas.width = FILM_WIDTH;
  canvas.height = FILM_HEIGHT;
  return new Promise((resolve) => {
    const stream = canvas.captureStream(30);
    music?.stream.getAudioTracks().forEach((track) => stream.addTrack(track));
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 3_500_000 });
    const chunks: Blob[] = [];
    let frame = 0;
    let playing = false;
    let failed = false;
    const finish = (broken: boolean) => {
      failed ||= broken;
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", hidden);
      signal.removeEventListener("abort", abort);
      if (failed) music?.stop();
      if (recorder.state !== "inactive") recorder.stop();
      else resolve(null);
    };
    const abort = () => finish(true);
    // A hidden page stops painting; a film with a frozen middle is no film.
    const hidden = () => document.visibilityState === "hidden" && finish(true);
    recorder.ondataavailable = ({ data }) => data.size > 0 && chunks.push(data);
    recorder.onerror = abort;
    recorder.onstop = () => {
      stream.getTracks().forEach((track) => track.stop());
      resolve(failed || chunks.length === 0 ? null : new Blob(chunks, { type: mimeType }));
    };
    signal.addEventListener("abort", abort);
    document.addEventListener("visibilitychange", hidden);

    let started = 0;
    let painted = -Infinity;
    const step = (now: number) => {
      started ||= now;
      const time = (now - started) / 1000;
      try {
        if (now - painted > FRAME_MS || time >= FILM_SECONDS) {
          painted = now;
          paint(ctx, Math.min(time, FILM_SECONDS));
        }
        if (!playing && time >= MUSIC_AT - 0.1) {
          playing = true;
          music?.start();
        }
      } catch {
        finish(true);
        return;
      }
      if (time >= FILM_SECONDS) finish(false);
      else frame = requestAnimationFrame(step);
    };
    try {
      paint(ctx, 0);
      recorder.start(1000);
      frame = requestAnimationFrame(step);
    } catch {
      finish(true);
    }
  });
}
