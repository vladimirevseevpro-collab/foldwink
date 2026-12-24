/**
 * Foldwink share-card renderer.
 *
 * Produces a square 1080x1080 PNG in the Night Print Studio visual system.
 * The renderer is browser-only and intentionally has no runtime dependencies.
 */

const WIDTH = 1080;
const HEIGHT_SQUARE = 1080;
const HEIGHT_STORY = 1920;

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

const FONT_STACK =
  "'Manrope Variable', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";

export interface ShareCardLabels {
  solved?: string;
  closeCall?: string;
  time?: string;
  mistakes?: string;
  winkUsed?: string;
  noWink?: string;
  supporter?: string;
}

import { todayLocal } from "../utils/date";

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
  sealIcon?: string;
  sealLabel?: string;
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

function formatDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function fillRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  fill: string,
): void {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, width, height, radius);
  ctx.fill();
}

function drawFoldedCorner(
  ctx: CanvasRenderingContext2D,
  palette: ShareCardPalette,
  right: number,
  top: number,
  size: number,
): void {
  ctx.fillStyle = palette.accent;
  ctx.beginPath();
  ctx.moveTo(right - size, top);
  ctx.lineTo(right, top);
  ctx.lineTo(right, top + size);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = Math.max(3, size * 0.09);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(right - size * 0.45, top + size * 0.28);
  ctx.lineTo(right - size * 0.16, top + size * 0.57);
  ctx.stroke();
}

function drawBackground(
  ctx: CanvasRenderingContext2D,
  palette: ShareCardPalette,
  height: number,
): void {
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, WIDTH, height);

  ctx.strokeStyle = palette.line;
  ctx.lineWidth = 2;
  roundRect(ctx, 34, 34, WIDTH - 68, height - 68, 18);
  ctx.stroke();

  drawFoldedCorner(ctx, palette, WIDTH - 34, 34, 62);

  ctx.fillStyle = palette.accent;
  ctx.fillRect(74, 72, 72, 4);
  ctx.fillStyle = palette.line;
  ctx.fillRect(154, 72, 34, 4);
}

function drawBrandMark(
  ctx: CanvasRenderingContext2D,
  palette: ShareCardPalette,
  centerX: number,
  top: number,
): void {
  const size = 94;
  const x = centerX - size / 2;

  fillRoundRect(ctx, x, top + 7, size, size, 11, palette.paperEdge);
  fillRoundRect(ctx, x, top, size, size, 11, palette.paper);
  ctx.strokeStyle = palette.line;
  ctx.lineWidth = 2;
  roundRect(ctx, x, top, size, size, 11);
  ctx.stroke();

  const tile = 29;
  const gap = 8;
  const tileX = x + 10;
  const tileY = top + 10;
  palette.solved.forEach((color, index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);
    fillRoundRect(
      ctx,
      tileX + col * (tile + gap),
      tileY + row * (tile + gap),
      tile,
      tile,
      5,
      color,
    );
  });
  drawFoldedCorner(ctx, palette, x + size, top, 25);
}

function drawWordmark(
  ctx: CanvasRenderingContext2D,
  palette: ShareCardPalette,
  baseline: number,
): void {
  ctx.font = `800 88px ${FONT_STACK}`;
  ctx.textBaseline = "alphabetic";
  const foldWidth = ctx.measureText("Fold").width;
  const winkWidth = ctx.measureText("wink").width;
  const x = (WIDTH - foldWidth - winkWidth) / 2;

  ctx.textAlign = "left";
  ctx.fillStyle = palette.text;
  ctx.fillText("Fold", x, baseline);
  ctx.fillStyle = palette.accent;
  ctx.fillText("wink", x + foldWidth, baseline);

  const lineY = baseline + 24;
  ctx.fillStyle = palette.line;
  ctx.fillRect(WIDTH / 2 - 86, lineY, 66, 3);
  ctx.fillRect(WIDTH / 2 + 20, lineY, 66, 3);
  ctx.save();
  ctx.translate(WIDTH / 2, lineY + 1);
  ctx.rotate(Math.PI / 4);
  ctx.strokeStyle = palette.accentEdge;
  ctx.lineWidth = 3;
  ctx.strokeRect(-7, -7, 14, 14);
  ctx.restore();
}

function fittedFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  preferred: number,
  minimum: number,
  weight: number,
): number {
  let size = preferred;
  while (size > minimum) {
    ctx.font = `${weight} ${size}px ${FONT_STACK}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  }
  return size;
}

function drawCenteredText(
  ctx: CanvasRenderingContext2D,
  text: string,
  y: number,
  maxWidth: number,
  preferredSize: number,
  minimumSize: number,
  weight: number,
  color: string,
): void {
  const size = fittedFontSize(ctx, text, maxWidth, preferredSize, minimumSize, weight);
  ctx.font = `${weight} ${size}px ${FONT_STACK}`;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(text, WIDTH / 2, y);
}

function drawSupporterSeal(
  ctx: CanvasRenderingContext2D,
  palette: ShareCardPalette,
  label: string,
  top = 112,
): void {
  ctx.save();
  ctx.translate(78, top);
  ctx.rotate(-0.045);
  fillRoundRect(ctx, 0, 0, 198, 48, 7, palette.solved[0]);
  ctx.strokeStyle = palette.solvedEdge[0];
  ctx.lineWidth = 2;
  roundRect(ctx, 0, 0, 198, 48, 7);
  ctx.stroke();
  ctx.fillStyle = palette.ink;
  ctx.font = `800 22px ${FONT_STACK}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 99, 25, 170);
  ctx.restore();
}

function drawArchetypeBadge(
  ctx: CanvasRenderingContext2D,
  palette: ShareCardPalette,
  badge: string,
  centerX: number,
  centerY: number,
): void {
  ctx.save();
  ctx.font = `800 20px ${FONT_STACK}`;
  const textWidth = ctx.measureText(badge).width;
  const paddingX = 24;
  const badgeWidth = textWidth + paddingX * 2;
  const badgeHeight = 42;
  const x = centerX - badgeWidth / 2;
  const y = centerY - badgeHeight / 2;

  fillRoundRect(ctx, x, y, badgeWidth, badgeHeight, 21, palette.surfaceHi);
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, badgeWidth, badgeHeight, 21);
  ctx.stroke();

  ctx.fillStyle = palette.accent;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(badge, centerX, centerY);
  ctx.restore();
}

function drawMetricStrip(
  ctx: CanvasRenderingContext2D,
  palette: ShareCardPalette,
  opts: ShareCardOptions,
  y: number,
): void {
  const labels = opts.labels ?? {};
  const thirdValue =
    opts.difficulty === "medium"
      ? opts.winkUsed
        ? (labels.winkUsed ?? "Wink used")
        : (labels.noWink ?? "No Wink")
      : (opts.difficultyLabel ?? opts.difficulty);
  const cells = [
    { value: formatDuration(opts.durationMs), label: labels.time ?? "Time" },
    { value: `${opts.mistakesUsed}/4`, label: labels.mistakes ?? "Mistakes" },
    {
      value: thirdValue,
      label: opts.difficulty === "medium" ? (opts.difficultyLabel ?? opts.difficulty) : "LEVEL",
    },
  ];

  const left = 222;
  const width = WIDTH - left * 2;
  const cellWidth = width / cells.length;
  ctx.fillStyle = palette.line;
  ctx.fillRect(left, y, width, 2);
  ctx.fillRect(left, y + 104, width, 2);

  cells.forEach((cell, index) => {
    const centerX = left + cellWidth * (index + 0.5);
    if (index > 0) {
      ctx.fillStyle = palette.line;
      ctx.fillRect(left + cellWidth * index, y + 22, 2, 62);
    }
    const valueSize = fittedFontSize(ctx, cell.value, cellWidth - 30, 32, 21, 750);
    ctx.font = `750 ${valueSize}px ${FONT_STACK}`;
    ctx.fillStyle = palette.text;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(cell.value, centerX, y + 48);
    ctx.font = `650 18px ${FONT_STACK}`;
    ctx.fillStyle = palette.muted;
    ctx.fillText(cell.label.toUpperCase(), centerX, y + 78, cellWidth - 24);
  });
}

function drawMarker(
  ctx: CanvasRenderingContext2D,
  palette: ShareCardPalette,
  row: number,
  centerX: number,
  centerY: number,
): void {
  ctx.fillStyle = palette.ink;
  ctx.beginPath();
  if (row % 4 === 0) {
    ctx.arc(centerX, centerY, 8, 0, Math.PI * 2);
  } else if (row % 4 === 1) {
    ctx.moveTo(centerX, centerY - 10);
    ctx.lineTo(centerX + 10, centerY);
    ctx.lineTo(centerX, centerY + 10);
    ctx.lineTo(centerX - 10, centerY);
    ctx.closePath();
  } else if (row % 4 === 2) {
    ctx.moveTo(centerX, centerY - 10);
    ctx.lineTo(centerX + 10, centerY + 9);
    ctx.lineTo(centerX - 10, centerY + 9);
    ctx.closePath();
  } else {
    ctx.rect(centerX - 8, centerY - 8, 16, 16);
  }
  ctx.fill();
}

function drawGrid(
  ctx: CanvasRenderingContext2D,
  palette: ShareCardPalette,
  opts: ShareCardOptions,
  y: number,
  cell = 72,
  gap = 12,
): void {
  const totalWidth = 4 * cell + 3 * gap;
  const startX = (WIDTH - totalWidth) / 2;
  const solvedSet = new Set(opts.solvedGroupIds);

  opts.groupOrder.forEach((groupId, row) => {
    const solved = solvedSet.has(groupId);
    for (let col = 0; col < 4; col++) {
      const x = startX + col * (cell + gap);
      const top = y + row * (cell + gap);
      const fill = solved ? palette.solved[row % 4] : palette.surfaceHi;
      const edge = solved ? palette.solvedEdge[row % 4] : palette.surface;

      fillRoundRect(ctx, x, top + 6, cell, cell, 10, edge);
      fillRoundRect(ctx, x, top, cell, cell, 10, fill);
      ctx.strokeStyle = solved ? edge : palette.line;
      ctx.lineWidth = 2;
      roundRect(ctx, x, top, cell, cell, 10);
      ctx.stroke();

      if (solved) drawMarker(ctx, palette, row, x + cell / 2, top + cell / 2);
      if (opts.winkedGroupId === groupId && col === 3) {
        drawFoldedCorner(ctx, palette, x + cell, top, Math.floor(cell * 0.38));
      }
    }
  });
}

function drawPerforation(
  ctx: CanvasRenderingContext2D,
  palette: ShareCardPalette,
  y: number,
): void {
  ctx.save();
  ctx.strokeStyle = palette.line;
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(60, y);
  ctx.lineTo(WIDTH - 60, y);
  ctx.stroke();
  ctx.setLineDash([]);

  // Left and right ticket notch cutouts
  ctx.fillStyle = palette.bg;
  ctx.beginPath();
  ctx.arc(34, y, 10, -Math.PI / 2, Math.PI / 2);
  ctx.fill();
  ctx.strokeStyle = palette.line;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(WIDTH - 34, y, 10, Math.PI / 2, -Math.PI / 2);
  ctx.fill();
  ctx.strokeStyle = palette.line;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawPostalStamp(
  ctx: CanvasRenderingContext2D,
  palette: ShareCardPalette,
  x: number,
  y: number,
  solved: boolean,
  label: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.055); // ~3.1 deg organic artisan tilt

  const w = 176;
  const h = 72;
  const stampColor = solved ? palette.accent : palette.muted;

  ctx.strokeStyle = stampColor;
  ctx.lineWidth = 2.5;
  roundRect(ctx, -w / 2, -h / 2, w, h, 8);
  ctx.stroke();

  // Inner subtle border
  ctx.strokeStyle = palette.line;
  ctx.lineWidth = 1;
  roundRect(ctx, -w / 2 + 4, -h / 2 + 4, w - 8, h - 8, 5);
  ctx.stroke();

  ctx.fillStyle = stampColor;
  ctx.font = `800 13px ${FONT_STACK}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillText("FOLDWINK POST", 0, -12);

  ctx.font = `700 11px ${FONT_STACK}`;
  ctx.fillStyle = palette.text;
  ctx.fillText("DAILY EDITION", 0, 4);

  ctx.font = `800 12px ${FONT_STACK}`;
  ctx.fillStyle = solved ? palette.solved[0] : palette.muted;
  ctx.fillText(solved ? "★ SOLVED ★" : label.toUpperCase(), 0, 21);

  ctx.restore();
}

function drawBarcode(
  ctx: CanvasRenderingContext2D,
  palette: ShareCardPalette,
  x: number,
  y: number,
  width: number,
  height: number,
): void {
  ctx.save();
  ctx.fillStyle = palette.line;
  const barCount = 32;
  const barWidth = width / (barCount * 1.5);
  for (let i = 0; i < barCount; i++) {
    const isThick = (i * 7 + 3) % 4 === 0;
    const curX = x + i * barWidth * 1.5;
    ctx.fillRect(curX, y, isThick ? barWidth * 1.6 : barWidth * 0.8, height);
  }
  ctx.restore();
}

function drawFooter(
  ctx: CanvasRenderingContext2D,
  palette: ShareCardPalette,
  height: number,
): void {
  drawBarcode(ctx, palette, 74, height - 68, 180, 20);
  ctx.fillStyle = palette.muted;
  ctx.font = `600 20px ${FONT_STACK}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillText("neural-void.com/foldwink", WIDTH / 2, height - 52);
  drawBarcode(ctx, palette, WIDTH - 254, height - 68, 180, 20);
}

function drawPersonalWaxSeal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  icon: string,
  label?: string,
  kintsugi?: boolean,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.04);

  // Drop shadow
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 2, 42, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
  ctx.shadowColor = "rgba(0, 0, 0, 0.6)";
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  ctx.fill();
  ctx.restore();

  // Outer melted wax pool (deep crimson wax)
  ctx.beginPath();
  ctx.arc(0, 0, 40, 0, Math.PI * 2);
  ctx.fillStyle = "#871f1f";
  ctx.fill();

  // Highlight crest rim (top-left arc)
  ctx.beginPath();
  ctx.arc(0, 0, 39, Math.PI * 0.8, Math.PI * 1.8);
  ctx.strokeStyle = "#b53e3e";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Inner stamped circle impression
  ctx.beginPath();
  ctx.arc(0, 0, 33, 0, Math.PI * 2);
  ctx.fillStyle = "#9e2a2b";
  ctx.fill();
  ctx.strokeStyle = "#5a1313";
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Kintsugi golden repair vein across the wax seal
  if (kintsugi) {
    ctx.save();
    ctx.strokeStyle = "#d4af37";
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.shadowColor = "#e5c158";
    ctx.shadowBlur = 5;
    ctx.beginPath();
    ctx.moveTo(-28, -14);
    ctx.bezierCurveTo(-10, -4, 4, 3, 26, 20);
    ctx.stroke();

    // Branch vein
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(4, 3);
    ctx.bezierCurveTo(12, -7, 20, -11, 28, -9);
    ctx.stroke();
    ctx.restore();
  }

  // Center crest icon (e.g. 🦅, 🧭, 🗝️, 🦉, 🌿)
  ctx.font = "26px serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(icon, 0, -2);

  // Micro label below
  ctx.font = `800 8px ${FONT_STACK}`;
  ctx.fillStyle = kintsugi ? "#ffd700" : "#f5d580";
  ctx.fillText(
    kintsugi ? "KINTSUGI" : label ? label.toUpperCase().slice(0, 14) : "ARCHIVIST",
    0,
    24,
    54,
  );

  ctx.restore();
}

function drawPostalCancellationMark(
  ctx: CanvasRenderingContext2D,
  palette: ShareCardPalette,
  x: number,
  y: number,
  dateStr: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.07);

  ctx.globalAlpha = 0.65;
  const inkColor = palette.muted;
  ctx.strokeStyle = inkColor;

  // Outer postmark circle
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 36, 0, Math.PI * 2);
  ctx.stroke();

  // Inner concentric ring
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.stroke();

  // Date and postal archive text
  ctx.fillStyle = inkColor;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `800 8px ${FONT_STACK}`;
  ctx.fillText("FOLDWINK POST", 0, -15);

  ctx.font = `700 10px ${FONT_STACK}`;
  ctx.fillText(dateStr.replace(/-/g, "."), 0, 0);

  ctx.font = `700 8px ${FONT_STACK}`;
  ctx.fillText("BUREAU № 1", 0, 15);

  // Wavy killer lines extending horizontally across the stamp
  ctx.beginPath();
  ctx.lineWidth = 1.8;
  const lineOffsets = [-16, -8, 0, 8, 16];
  for (const dy of lineOffsets) {
    ctx.moveTo(34, dy);
    ctx.bezierCurveTo(55, dy - 5, 75, dy + 5, 95, dy);
    ctx.bezierCurveTo(115, dy - 5, 135, dy + 5, 155, dy);
    ctx.bezierCurveTo(175, dy - 5, 195, dy + 5, 215, dy);
  }
  ctx.stroke();

  ctx.restore();
}

export function drawShareCard(canvas: HTMLCanvasElement, opts: ShareCardOptions): void {
  const isStory = opts.format === "story";
  const height = isStory ? HEIGHT_STORY : HEIGHT_SQUARE;
  const palette = getShareCardPalette(opts.theme);
  canvas.width = WIDTH;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  drawBackground(ctx, palette, height);

  if (isStory) {
    drawBrandMark(ctx, palette, WIDTH / 2, 160);
    drawWordmark(ctx, palette, 380);

    if (opts.sealIcon) {
      drawPersonalWaxSeal(ctx, 140, 168, opts.sealIcon, opts.sealLabel, opts.kintsugiRestored);
    }

    if (opts.supporter) {
      drawSupporterSeal(ctx, palette, opts.labels?.supporter ?? "Supporter", 228);
    }

    drawPostalStamp(
      ctx,
      palette,
      WIDTH - 148,
      168,
      opts.result === "win",
      opts.difficultyLabel ?? opts.difficulty,
    );
    drawPostalCancellationMark(ctx, palette, WIDTH - 275, 168, opts.dateStr ?? todayLocal());

    drawCenteredText(ctx, opts.subtitle, 450, 800, 34, 24, 650, palette.accent);
    const headline =
      opts.result === "win"
        ? (opts.labels?.solved ?? "Solved")
        : (opts.labels?.closeCall ?? "Close call");
    drawCenteredText(
      ctx,
      headline,
      560,
      900,
      118,
      64,
      800,
      opts.result === "win" ? palette.text : palette.muted,
    );
    drawCenteredText(ctx, opts.title, 620, 800, 32, 22, 650, palette.muted);

    if (opts.archetype) {
      drawArchetypeBadge(ctx, palette, opts.archetype, WIDTH / 2, 680);
    }

    drawMetricStrip(ctx, palette, opts, 750);
    drawGrid(ctx, palette, opts, 920, 108, 18);

    drawCenteredText(
      ctx,
      "Can you solve today's puzzle?",
      1640,
      800,
      28,
      20,
      600,
      palette.text,
    );
    drawPerforation(ctx, palette, 1780);
    drawFooter(ctx, palette, height);
  } else {
    drawBrandMark(ctx, palette, WIDTH / 2, 60);
    drawWordmark(ctx, palette, 260);

    if (opts.sealIcon) {
      drawPersonalWaxSeal(ctx, 140, 100, opts.sealIcon, opts.sealLabel, opts.kintsugiRestored);
    }

    if (opts.supporter) {
      drawSupporterSeal(ctx, palette, opts.labels?.supporter ?? "Supporter", 158);
    }

    drawPostalStamp(
      ctx,
      palette,
      WIDTH - 148,
      100,
      opts.result === "win",
      opts.difficultyLabel ?? opts.difficulty,
    );
    drawPostalCancellationMark(ctx, palette, WIDTH - 275, 100, opts.dateStr ?? todayLocal());

    drawCenteredText(ctx, opts.subtitle, 330, 760, 28, 20, 650, palette.accent);
    const headline =
      opts.result === "win"
        ? (opts.labels?.solved ?? "Solved")
        : (opts.labels?.closeCall ?? "Close call");
    drawCenteredText(
      ctx,
      headline,
      408,
      860,
      96,
      54,
      800,
      opts.result === "win" ? palette.text : palette.muted,
    );
    drawCenteredText(ctx, opts.title, 450, 760, 28, 18, 650, palette.muted);

    if (opts.archetype) {
      drawArchetypeBadge(ctx, palette, opts.archetype, WIDTH / 2, 496);
      drawMetricStrip(ctx, palette, opts, 538);
      drawGrid(ctx, palette, opts, 660);
    } else {
      drawMetricStrip(ctx, palette, opts, 514);
      drawGrid(ctx, palette, opts, 638);
    }

    drawPerforation(ctx, palette, 978);
    drawFooter(ctx, palette, height);
  }
}

export async function renderShareCard(opts: ShareCardOptions): Promise<Blob | null> {
  if (!isShareCardSupported()) return null;
  try {
    // Canvas captures the font available at draw time. Waiting here makes the
    // preview and exported blob deterministic; the CSS-style stack still has
    // system fallbacks when the custom face fails to load.
    if (document.fonts?.ready) await document.fonts.ready;
    const canvas = document.createElement("canvas");
    drawShareCard(canvas, opts);
    return await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  } catch {
    return null;
  }
}
