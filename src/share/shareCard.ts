/**
 * Foldwink share-card renderer.
 *
 * Produces a postcard: 1080x1080, or 1080x1920 for stories.
 * The renderer is browser-only and intentionally has no runtime dependencies.
 */

const WIDTH = 1080;
const HEIGHT_SQUARE = 1080;
const HEIGHT_STORY = 1920;

import { CRESTS, WAX_BLOB, WAX_COLORS } from "../progression/crests";
import { todayLocal } from "../utils/date";
import { loadTheme, type DeskTheme } from "../styles/themes";

export interface ShareCardPalette {
  bg: string;
  surface: string;
  surfaceHi: string;
  line: string;
  text: string;
  muted: string;
  accent: string;
  accentEdge: string;
  paper: string;
  paperEdge: string;
  ink: string;
  solved: readonly [string, string, string, string];
  solvedEdge: readonly [string, string, string, string];
}

const SHARED_CARD_STAMPS = {
  paper: "#fffdf7",
  paperEdge: "#b5a47e",
  ink: "#2b1d15",
  solved: ["#f3cb65", "#7bc88f", "#ea8878", "#bfa7f2"] as const,
  solvedEdge: ["#c89f38", "#50a266", "#be5e4e", "#8f74cf"] as const,
};

const THEME_PALETTES: Record<DeskTheme, ShareCardPalette> = {
  walnut: {
    bg: "#1a1614",
    surface: "#251e19",
    surfaceHi: "#322720",
    line: "#48392f",
    text: "#f7efe1",
    muted: "#aa9987",
    accent: "#e27a5b",
    accentEdge: "#b8573b",
    ...SHARED_CARD_STAMPS,
  },
  matcha: {
    bg: "#121914",
    surface: "#1a241e",
    surfaceHi: "#233128",
    line: "#324437",
    text: "#f2f7f2",
    muted: "#8da693",
    accent: "#60b278",
    accentEdge: "#428e57",
    ...SHARED_CARD_STAMPS,
  },
  midnight: {
    bg: "#10131c",
    surface: "#181d2c",
    surfaceHi: "#22293e",
    line: "#2f3954",
    text: "#f0f3fa",
    muted: "#8a95b0",
    accent: "#a58ded",
    accentEdge: "#8062d6",
    ...SHARED_CARD_STAMPS,
  },
  manila: {
    bg: "#1f1a14",
    surface: "#2b241c",
    surfaceHi: "#3b3227",
    line: "#524536",
    text: "#fbf5ea",
    muted: "#b5a48d",
    accent: "#df9f43",
    accentEdge: "#b87b22",
    ...SHARED_CARD_STAMPS,
  },
  hearth: {
    bg: "#170f0c",
    surface: "#241814",
    surfaceHi: "#33221b",
    line: "#4c3328",
    text: "#fbeee0",
    muted: "#c3a48f",
    accent: "#f0843c",
    accentEdge: "#b85a20",
    ...SHARED_CARD_STAMPS,
  },
  chalk: {
    bg: "#18211e",
    surface: "#202c28",
    surfaceHi: "#2a3934",
    line: "#42564e",
    text: "#f4f4ec",
    muted: "#a5b8af",
    accent: "#f2d16b",
    accentEdge: "#bb983a",
    ...SHARED_CARD_STAMPS,
  },
  silk: {
    bg: "#1b1412",
    surface: "#2a1f1c",
    surfaceHi: "#392b27",
    line: "#574239",
    text: "#fbf1ea",
    muted: "#c4aa9d",
    accent: "#e8b7a0",
    accentEdge: "#b98570",
    ...SHARED_CARD_STAMPS,
  },
};

export function getShareCardPalette(theme?: DeskTheme): ShareCardPalette {
  const key = theme ?? loadTheme();
  return THEME_PALETTES[key] ?? THEME_PALETTES.walnut;
}

export const FONT_STACK =
  "'Manrope Variable', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";

export interface ShareCardLabels {
  solved?: string;
  closeCall?: string;
  time?: string;
  mistakes?: string;
  winkUsed?: string;
  noWink?: string;
  supporter?: string;
  /** One handwritten line on the story format. */
  invite?: string;
}

export interface ShareCardOptions {
  mode: "daily" | "standard";
  title: string;
  subtitle: string;
  result: "win" | "loss";
  mistakesUsed: number;
  durationMs: number;
  difficulty: "easy" | "medium" | "hard";
  difficultyLabel?: string;
  groupOrder: readonly string[];
  solvedGroupIds: readonly string[];
  winkUsed: boolean;
  winkAvailable: boolean;
  winkedGroupId?: string | null;
  supporter?: boolean;
  archetype?: string;
  format?: "square" | "story";
  labels?: ShareCardLabels;
  sealId?: string;
  dateStr?: string;
  kintsugiRestored?: boolean;
  theme?: DeskTheme;
}

export function isShareCardSupported(): boolean {
  return (
    typeof document !== "undefined" &&
    typeof HTMLCanvasElement !== "undefined" &&
    typeof document.createElement === "function"
  );
}

export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export const SERIF = "'Alegreya Variable', Georgia, serif";
export const HAND = "'Marck Script', 'Segoe Script', cursive";
export const INK = "#2b1d15";
export const SEPIA = "#5b3418";
const FAINT = "rgba(92, 58, 22, 0.4)";

interface CardImages {
  desk: HTMLImageElement | null;
  washi: HTMLImageElement | null;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** The largest size, down to `min`, at which the text fits; sets the font. */
export function fitFont(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  max: number,
  min: number,
  weight: number,
  family: string,
): number {
  let size = max;
  do {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  } while (size > min);
  return size;
}

/** Pale theme accents are deepened until they read as ink on cream paper. */
function inkOf(hex: string): string {
  const channel = (at: number) => parseInt(hex.slice(at, at + 2), 16);
  const [red, green, blue] = [channel(1), channel(3), channel(5)];
  const luma = 0.3 * red + 0.59 * green + 0.11 * blue;
  const factor = Math.min(1, 96 / luma);
  return `rgb(${[red, green, blue].map((c) => Math.round(c * factor)).join(", ")})`;
}

function dropShadow(ctx: CanvasRenderingContext2D, blur: number, y: number, alpha: number) {
  ctx.shadowColor = `rgba(0, 0, 0, ${alpha})`;
  ctx.shadowBlur = blur;
  ctx.shadowOffsetY = y;
}

/** The player's own desk, lit by the same lamp as in the game. */
export function drawDesk(
  ctx: CanvasRenderingContext2D,
  palette: ShareCardPalette,
  height: number,
  desk: HTMLImageElement | null,
): void {
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, WIDTH, height);
  if (desk) {
    const scale = Math.max(WIDTH / desk.width, height / desk.height);
    const w = desk.width * scale;
    const h = desk.height * scale;
    ctx.drawImage(desk, (WIDTH - w) / 2, (height - h) / 2, w, h);
  }
  const light = ctx.createRadialGradient(
    WIDTH * 0.42,
    height * 0.34,
    60,
    WIDTH / 2,
    height / 2,
    height * 0.72,
  );
  light.addColorStop(0, "rgba(255, 214, 160, 0.16)");
  light.addColorStop(0.5, "rgba(0, 0, 0, 0.22)");
  light.addColorStop(1, "rgba(0, 0, 0, 0.72)");
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, WIDTH, height);
}

export function drawSheet(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  washi: HTMLImageElement | null,
): void {
  ctx.save();
  dropShadow(ctx, 60, 34, 0.6);
  ctx.fillStyle = "#faf0da";
  roundRect(ctx, 0, 0, w, h, 8);
  ctx.fill();
  ctx.restore();
  ctx.save();
  roundRect(ctx, 0, 0, w, h, 8);
  ctx.clip();
  const fibres = washi && ctx.createPattern(washi, "repeat");
  if (fibres) {
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = fibres;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = "source-over";
  }
  const sheen = ctx.createLinearGradient(0, 0, w, h);
  sheen.addColorStop(0, "rgba(255, 255, 255, 0.6)");
  sheen.addColorStop(0.46, "rgba(255, 255, 255, 0)");
  sheen.addColorStop(1, "rgba(120, 84, 40, 0.18)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

/** A postage stamp with the day of the month, cancelled with wavy lines. */
function drawPostage(
  ctx: CanvasRenderingContext2D,
  palette: ShareCardPalette,
  x: number,
  y: number,
  date: string,
): void {
  const w = 148;
  const h = 176;
  const day = String(Number(date.slice(8, 10)) || "");
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.05);
  ctx.save();
  dropShadow(ctx, 12, 5, 0.3);
  ctx.fillStyle = "#fffdf5";
  ctx.beginPath();
  // Perforation: small bites along each edge, walked clockwise.
  const bite = 5.5;
  const step = 13.5;
  ctx.moveTo(0, 0);
  for (let i = step / 2; i < w; i += step) ctx.arc(i, 0, bite, Math.PI, 0, true);
  ctx.lineTo(w, 0);
  for (let i = step / 2; i < h; i += step) ctx.arc(w, i, bite, -Math.PI / 2, Math.PI / 2, true);
  ctx.lineTo(w, h);
  for (let i = w - step / 2; i > 0; i -= step) ctx.arc(i, h, bite, 0, Math.PI, true);
  ctx.lineTo(0, h);
  for (let i = h - step / 2; i > 0; i -= step)
    ctx.arc(0, i, bite, Math.PI / 2, -Math.PI / 2, true);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = palette.accentEdge;
  ctx.fillRect(14, 14, w - 28, h - 28);
  ctx.fillStyle = "#fff8e8";
  ctx.textAlign = "center";
  ctx.font = `800 82px ${SERIF}`;
  ctx.fillText(day, w / 2, 110);
  ctx.font = `700 15px ${FONT_STACK}`;
  ctx.fillText("FOLDWINK", w / 2, 144, w - 40);
  ctx.restore();

  ctx.save();
  ctx.translate(x - 96, y + 74);
  ctx.rotate(-0.12);
  ctx.strokeStyle = "rgba(43, 29, 21, 0.42)";
  ctx.lineWidth = 3;
  for (let line = 0; line < 5; line += 1) {
    ctx.beginPath();
    for (let i = 0; i <= 200; i += 4) {
      const wave = Math.sin(i / 15) * 6 + line * 16;
      if (i === 0) ctx.moveTo(i, wave);
      else ctx.lineTo(i, wave);
    }
    ctx.stroke();
  }
  ctx.restore();
}

const TILE_COLORS = [
  ["#f3cb65", "#b88f2e"],
  ["#7bc88f", "#46965c"],
  ["#ea8878", "#b25445"],
  ["#bfa7f2", "#7e69be"],
] as const;

/** The board itself: found groups are coloured paper, the rest stays empty. */
function drawBoard(
  ctx: CanvasRenderingContext2D,
  opts: ShareCardOptions,
  x: number,
  y: number,
  tileW: number,
  tileH: number,
  gap: number,
): void {
  const solved = opts.solvedGroupIds.filter((id) => opts.groupOrder.includes(id));
  const missed = opts.groupOrder.filter((id) => !solved.includes(id));
  [...solved, ...missed].forEach((id, row) => {
    const top = y + row * (tileH + gap);
    const [face, edge] = TILE_COLORS[opts.groupOrder.indexOf(id) % TILE_COLORS.length];
    for (let column = 0; column < 4; column += 1) {
      const left = x + column * (tileW + gap);
      ctx.save();
      ctx.translate(left + tileW / 2, top + tileH / 2);
      ctx.rotate((((row * 7 + column * 5) % 5) - 2) * 0.006);
      ctx.translate(-tileW / 2, -tileH / 2);
      if (!solved.includes(id)) {
        ctx.setLineDash([8, 7]);
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = FAINT;
        roundRect(ctx, 0, 0, tileW, tileH, 10);
        ctx.stroke();
        ctx.restore();
        continue;
      }
      ctx.save();
      dropShadow(ctx, 12, 8, 0.28);
      ctx.fillStyle = edge;
      roundRect(ctx, 0, 6, tileW, tileH, 10);
      ctx.fill();
      ctx.restore();
      const paper = ctx.createLinearGradient(0, 0, tileW, tileH);
      paper.addColorStop(0, "rgba(255, 255, 255, 0.5)");
      paper.addColorStop(0.5, "rgba(255, 255, 255, 0)");
      paper.addColorStop(1, "rgba(90, 50, 10, 0.14)");
      roundRect(ctx, 0, 0, tileW, tileH, 10);
      ctx.fillStyle = face;
      ctx.fill();
      ctx.fillStyle = paper;
      ctx.fill();
      // The group opened with a Wink keeps a folded corner.
      if (id === opts.winkedGroupId && column === 3) {
        ctx.fillStyle = "#fffdf5";
        ctx.beginPath();
        ctx.moveTo(tileW - 30, 0);
        ctx.lineTo(tileW, 30);
        ctx.lineTo(tileW - 30, 30);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  });
}

export function drawWax(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  sealId: string,
  kintsugi?: boolean,
): void {
  const [light, base, dark] = WAX_COLORS[sealId] ?? WAX_COLORS.seal_raven;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.15);
  ctx.scale(size / 100, size / 100);
  ctx.translate(-50, -50);
  const blob = new Path2D(WAX_BLOB);
  const wax = ctx.createRadialGradient(36, 28, 4, 50, 50, 62);
  wax.addColorStop(0, light);
  wax.addColorStop(0.5, base);
  wax.addColorStop(1, dark);
  ctx.save();
  dropShadow(ctx, 12, 6, 0.45);
  ctx.fillStyle = wax;
  ctx.fill(blob);
  ctx.restore();
  const ring = (radius: number, color: string, width: number, offset: number) => {
    ctx.beginPath();
    ctx.arc(50 + offset, 50 + offset, radius, 0, Math.PI * 2);
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  };
  ring(35, light, 2.4, 0.9);
  ring(35, dark, 2.4, 0);
  // The crest is pressed in: a lit edge below, a dark face on top.
  const crest = new Path2D(CRESTS[sealId] ?? CRESTS.seal_raven);
  ctx.translate(1.3, 1.5);
  ctx.fillStyle = light;
  ctx.fill(crest, "evenodd");
  ctx.translate(-1.3, -1.5);
  ctx.fillStyle = dark;
  ctx.fill(crest, "evenodd");
  if (kintsugi) {
    ctx.strokeStyle = "#e5b93c";
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(14, 30);
    ctx.bezierCurveTo(36, 42, 54, 52, 84, 74);
    ctx.moveTo(54, 52);
    ctx.bezierCurveTo(64, 40, 74, 34, 86, 34);
    ctx.stroke();
  }
  ctx.restore();
}

/** The board in small, for the film. */
export function drawMiniBoard(
  ctx: CanvasRenderingContext2D,
  opts: ShareCardOptions,
  x: number,
  y: number,
): void {
  drawBoard(ctx, opts, x, y, 100, 42, 13);
}

/** The name of the game in two inks. */
export function drawWordmark(
  ctx: CanvasRenderingContext2D,
  palette: ShareCardPalette,
  x: number,
  y: number,
  size: number,
): void {
  ctx.font = `800 ${size}px ${SERIF}`;
  ctx.fillStyle = INK;
  ctx.fillText("Fold", x, y);
  const width = ctx.measureText("Fold").width;
  ctx.fillStyle = inkOf(palette.accentEdge);
  ctx.fillText("wink", x + width, y);
}

/** A postcard from the game: the player's desk, one sheet, their own seal. */
export function drawShareCard(
  canvas: HTMLCanvasElement,
  opts: ShareCardOptions,
  images: CardImages = { desk: null, washi: null },
): void {
  const isStory = opts.format === "story";
  const height = isStory ? HEIGHT_STORY : HEIGHT_SQUARE;
  const palette = getShareCardPalette(opts.theme);
  canvas.width = WIDTH;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  drawDesk(ctx, palette, height, images.desk);

  const w = 900;
  const h = isStory ? 1440 : 900;
  const pad = 68;
  const inner = w - pad * 2;
  ctx.save();
  ctx.translate(WIDTH / 2, height / 2);
  ctx.rotate(-0.022);
  ctx.translate(-w / 2, -h / 2);
  drawSheet(ctx, w, h, images.washi);

  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  drawWordmark(ctx, palette, pad, 116, 58);
  ctx.fillStyle = SEPIA;
  ctx.font = `650 25px ${FONT_STACK}`;
  ctx.fillText(opts.subtitle, pad, 158, inner - 280);

  drawPostage(ctx, palette, w - pad - 140, 52, opts.dateStr ?? todayLocal());

  const top = isStory ? 370 : 262;
  const headline =
    opts.result === "win"
      ? (opts.labels?.solved ?? "Solved")
      : (opts.labels?.closeCall ?? "Close call");
  ctx.fillStyle = INK;
  const headSize = fitFont(ctx, headline, inner - 170, isStory ? 128 : 104, 52, 800, SERIF);
  ctx.fillText(headline, pad, top + headSize * 0.3);
  ctx.fillStyle = SEPIA;
  if (opts.archetype) {
    fitFont(ctx, opts.archetype, inner, isStory ? 60 : 50, 30, 400, HAND);
    ctx.fillText(opts.archetype, pad + 4, top + headSize * 0.3 + (isStory ? 84 : 62));
  }

  const gap = isStory ? 18 : 14;
  const tileW = (inner - gap * 3) / 4;
  const tileH = isStory ? 124 : 82;
  const boardTop = isStory ? 550 : 388;
  drawBoard(ctx, opts, pad, boardTop, tileW, tileH, gap);

  const foot = boardTop + 4 * (tileH + gap) + (isStory ? 84 : 58);
  ctx.fillStyle = INK;
  ctx.font = `750 ${isStory ? 50 : 38}px ${FONT_STACK}`;
  ctx.fillText(`${formatDuration(opts.durationMs)}  ·  ${opts.mistakesUsed}/4`, pad, foot);
  if (opts.supporter) {
    ctx.fillStyle = palette.accentEdge;
    ctx.font = `700 22px ${FONT_STACK}`;
    ctx.fillText(opts.labels?.supporter ?? "Supporter", pad + 330, foot - 4, 200);
  }
  if (isStory && opts.labels?.invite) {
    ctx.fillStyle = SEPIA;
    fitFont(ctx, opts.labels.invite, inner - 190, 56, 30, 400, HAND);
    ctx.fillText(opts.labels.invite, pad, foot + 92);
  }
  ctx.fillStyle = SEPIA;
  ctx.font = `650 ${isStory ? 28 : 23}px ${FONT_STACK}`;
  ctx.fillText("neural-void.com/foldwink", pad, h - (isStory ? 56 : 34));

  if (opts.sealId) {
    const size = isStory ? 190 : 150;
    drawWax(
      ctx,
      w - pad - size / 2 + 10,
      foot + (isStory ? 60 : 14),
      size,
      opts.sealId,
      opts.kintsugiRestored,
    );
  }
  ctx.restore();
}

function loadImage(path: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = `${import.meta.env.BASE_URL}${path}`;
  });
}

/**
 * Canvas only uses faces that are already loaded, so this asks for them too.
 * The desk and the paper are optional: without them the card stays plain.
 */
export async function loadCardImages(theme?: DeskTheme): Promise<CardImages> {
  const sample = "Foldwink Решено Größe";
  const [desk, washi] = await Promise.all([
    loadImage(`desk/${theme ?? loadTheme()}/desk.webp`),
    loadImage("textures/washi.webp"),
    document.fonts?.load(`400 40px ${HAND}`, sample),
    document.fonts?.load(`800 40px ${SERIF}`, sample),
    document.fonts?.load(`650 24px ${FONT_STACK}`, sample),
  ]);
  return { desk, washi };
}

export async function renderShareCard(opts: ShareCardOptions): Promise<Blob | null> {
  if (!isShareCardSupported()) return null;
  try {
    const images = await loadCardImages(opts.theme);
    const canvas = document.createElement("canvas");
    drawShareCard(canvas, opts, images);
    return await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  } catch {
    return null;
  }
}
