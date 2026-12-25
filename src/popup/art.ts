import origami from "./origami.json";

/**
 * Every printed piece of the pop-up book, drawn once as cut and glued paper on
 * one sheet. Paths, not pictures, so the book costs almost nothing to load.
 */
export const ATLAS = 2048;
const DENSITY = 0.62;

type Pen = CanvasRenderingContext2D;
type Point = [number, number];
export type PieceName =
  | "back"
  | "wood"
  | "bush"
  | "front"
  | "page"
  | "cover"
  | "title"
  | "tail"
  | "body"
  | "head"
  | "headShut"
  | "headWink"
  | "plainPaper"
  | "wavePaper"
  | "goldPaper"
  | "birdCreases"
  | "craneCreases"
  | "plain";
/** Place on the sheet (x, y, w, h in 0..1) and size in scene units (W, H). */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
  W: number;
  H: number;
}
export type Rects = Record<PieceName, Rect>;

const random = (seed: number) => {
  let s = seed;
  return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x6d2b79f5) >>> 0) / 4294967296;
};

export function drawAtlas(accent: string): { canvas: HTMLCanvasElement; rects: Rects } {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = ATLAS;
  const g = canvas.getContext("2d")!;
  const rects = {} as Rects;
  let shelfX = 4,
    shelfY = 4,
    shelfH = 0;
  /** Reserves a place on the sheet. Width and height are in scene units, the origin is bottom centre, y up. */
  const cell = (
    name: PieceName,
    w: number,
    h: number,
    density: number,
    paint: (g: Pen, w: number, h: number) => void,
  ) => {
    const ppu = density * DENSITY;
    const W = Math.ceil(w * ppu),
      H = Math.ceil(h * ppu);
    if (shelfX + W + 6 > ATLAS) {
      shelfX = 4;
      shelfY += shelfH + 8;
      shelfH = 0;
    }
    g.save();
    g.beginPath();
    g.rect(shelfX, shelfY, W, H);
    g.clip();
    g.translate(shelfX + W / 2, shelfY + H);
    g.scale(ppu, -ppu);
    paint(g, w, h);
    g.restore();
    rects[name] = {
      x: shelfX / ATLAS,
      y: shelfY / ATLAS,
      w: W / ATLAS,
      h: H / ATLAS,
      W: w,
      H: h,
    };
    shelfX += W + 8;
    shelfH = Math.max(shelfH, H);
    if (shelfY + shelfH > ATLAS) throw new Error(`Paper sheet is full at ${name}`);
  };
  /** One glued piece: soft shadow under it, a light upper edge, slight tone drift. */
  const piece = (
    path: Path2D,
    fill: string,
    { s = 0.012, a = 0.34, edge = 0.5 }: { s?: number; a?: number; edge?: number } = {},
  ) => {
    g.save();
    if (s) {
      g.shadowColor = `rgba(30,14,6,${a})`;
      g.shadowBlur = s * 700 * DENSITY * 1.4;
      g.shadowOffsetY = s * 700 * DENSITY * 0.75;
      g.shadowOffsetX = s * 700 * DENSITY * 0.35;
    }
    g.fillStyle = fill;
    g.fill(path);
    g.restore();
    if (edge) {
      g.save();
      g.clip(path);
      g.lineWidth = 0.0055;
      g.strokeStyle = `rgba(255,240,214,${edge * 0.8})`;
      g.stroke(path);
      g.restore();
    }
  };
  const blob = (pts: Point[], wob = 0, seed = 1) => {
    // closed smooth curve through points
    const r = random(seed),
      q = pts.map(([x, y]): Point => [x + (r() - 0.5) * wob, y + (r() - 0.5) * wob]);
    const p = new Path2D(),
      n = q.length;
    const m = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const s = m(q[n - 1], q[0]);
    p.moveTo(...s);
    q.forEach((c, i) => {
      const e = m(c, q[(i + 1) % n]);
      p.quadraticCurveTo(c[0], c[1], e[0], e[1]);
    });
    p.closePath();
    return p;
  };
  const circle = (x: number, y: number, r: number, seed = 0) =>
    blob(
      Array.from(
        { length: 12 },
        (_, i): Point => [
          x + Math.cos((i / 6) * Math.PI) * r * 1.035,
          y + Math.sin((i / 6) * Math.PI) * r * 1.035,
        ],
      ),
      r * 0.05,
      seed + 3,
    );
  const poly = (pts: Point[]) => {
    const p = new Path2D();
    pts.forEach((q, i) => (i ? p.lineTo(...q) : p.moveTo(...q)));
    p.closePath();
    return p;
  };
  const leaf = (x: number, y: number, l: number, w: number, a: number) => {
    const p = new Path2D(),
      c = Math.cos(a),
      s = Math.sin(a),
      t = (u: number, v: number): Point => [x + u * c - v * s, y + u * s + v * c];
    p.moveTo(...t(0, 0));
    p.quadraticCurveTo(...t(l * 0.5, w), ...t(l, 0));
    p.quadraticCurveTo(...t(l * 0.5, -w), ...t(0, 0));
    return p;
  };
  const ridge = (w: number, base: number, pts: number[]) => {
    const p = new Path2D();
    p.moveTo(-w, -0.05);
    p.lineTo(-w, base + pts[0]);
    const n = pts.length - 1;
    for (let i = 0; i < n; i++) {
      const x0 = -w + (2 * w * i) / n,
        x1 = -w + (2 * w * (i + 1)) / n;
      p.bezierCurveTo(
        (x0 + x1) / 2,
        base + pts[i],
        (x0 + x1) / 2,
        base + pts[i + 1],
        x1,
        base + pts[i + 1],
      );
    }
    p.lineTo(w, -0.05);
    p.closePath();
    return p;
  };

  // Tree crowns: stacked paper drops and skirts, each with a cut rib.
  const lollipop = (x: number, y: number, r: number, cols: string[], seed: number) => {
    piece(
      poly([
        [x - 0.014, -0.02],
        [x + 0.014, -0.02],
        [x + 0.008, y],
        [x - 0.008, y],
      ]),
      "#6d4630",
      { s: 0.006 },
    );
    const body = blob(
      [
        [x, y + r * 1.75],
        [x + r * 0.78, y + r * 0.95],
        [x + r * 0.95, y + r * 0.1],
        [x + r * 0.5, y - r * 0.5],
        [x, y - r * 0.62],
        [x - r * 0.5, y - r * 0.5],
        [x - r * 0.95, y + r * 0.1],
        [x - r * 0.78, y + r * 0.95],
      ],
      r * 0.1,
      seed,
    );
    piece(body, cols[0]);
    g.save();
    g.clip(body);
    piece(
      blob(
        [
          [x + r * 0.1, y + r * 1.9],
          [x + r * 1.3, y + r],
          [x + r * 1.3, y - r],
          [x + r * 0.1, y - r * 0.8],
          [x + r * 0.32, y + r * 0.4],
        ],
        0,
        seed,
      ),
      cols[1],
      { s: 0.01, edge: 0.3 },
    );
    g.restore();
    g.save();
    g.strokeStyle = cols[2];
    g.lineWidth = 0.008;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(x, y - r * 0.55);
    g.lineTo(x, y + r * 1.1);
    for (const k of [0, 0.38, 0.72]) {
      g.moveTo(x, y + r * (k - 0.2));
      g.lineTo(x + r * (0.46 - k * 0.28), y + r * (k + 0.14));
      g.moveTo(x, y + r * (k - 0.2));
      g.lineTo(x - r * (0.46 - k * 0.28), y + r * (k + 0.14));
    }
    g.stroke();
    g.restore();
  };
  const pine = (x: number, h: number, w: number, cols: string[], seed: number) => {
    const r = random(seed);
    piece(
      poly([
        [x - 0.013, -0.02],
        [x + 0.013, -0.02],
        [x + 0.01, h * 0.25],
        [x - 0.01, h * 0.25],
      ]),
      "#5a3a2a",
      { s: 0.006 },
    );
    const n = 5;
    for (let i = 0; i < n; i++) {
      const y0 = h * (0.14 + i * 0.165),
        ww = w * (1 - i * 0.17),
        top = y0 + h * 0.3;
      const p = new Path2D();
      p.moveTo(x, Math.min(top, h));
      p.quadraticCurveTo(x + ww * 0.22, y0 + h * 0.1, x + ww * 0.5, y0);
      const k = 5;
      for (let j = 0; j < k; j++) {
        const a = x + ww * (0.5 - j / k),
          b = x + ww * (0.5 - (j + 1) / k);
        p.quadraticCurveTo((a + b) / 2, y0 - h * (0.035 + r() * 0.012), b, y0);
      }
      p.quadraticCurveTo(x - ww * 0.22, y0 + h * 0.1, x, Math.min(top, h));
      piece(p, cols[i % cols.length], { s: 0.01 });
    }
  };
  const mushroom = (x: number, y: number, r: number, c: string) => {
    piece(
      poly([
        [x - r * 0.22, y - 0.03],
        [x + r * 0.22, y - 0.03],
        [x + r * 0.16, y + r * 0.9],
        [x - r * 0.16, y + r * 0.9],
      ]),
      "#f3e4c6",
      { s: 0.006 },
    );
    const cap = new Path2D();
    cap.moveTo(x - r, y + r * 0.75);
    cap.bezierCurveTo(x - r * 0.9, y + r * 2.1, x + r * 0.9, y + r * 2.1, x + r, y + r * 0.75);
    cap.quadraticCurveTo(x, y + r * 0.5, x - r, y + r * 0.75);
    piece(cap, c);
    for (const [a, b, q] of [
      [-0.45, 1.12, 0.13],
      [0.1, 1.45, 0.16],
      [0.5, 1.0, 0.11],
    ] as const)
      piece(circle(x + a * r, y + b * r, q * r), "#fbf0d8", { s: 0.003, edge: 0 });
  };
  const fern = (x: number, y: number, l: number, a: number, c: string) => {
    g.save();
    g.strokeStyle = c;
    g.lineWidth = 0.009;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
    g.restore();
    for (let i = 1; i < 9; i++) {
      const t = i / 9,
        px = x + Math.cos(a) * l * t,
        py = y + Math.sin(a) * l * t,
        q = l * 0.36 * (1 - t * 0.75);
      piece(leaf(px, py, q, q * 0.2, a + 0.95), c, { s: 0.004, edge: 0 });
      piece(leaf(px, py, q, q * 0.2, a - 0.95), c, { s: 0.004, edge: 0 });
    }
  };
  const grass = (x: number, y: number, h: number, c: string, seed: number) => {
    const r = random(seed);
    for (let i = 0; i < 5; i++) {
      const a = Math.PI / 2 + (i - 2) * 0.22 + (r() - 0.5) * 0.15;
      piece(leaf(x + (i - 2) * 0.012, y, h * (0.75 + r() * 0.4), 0.013, a), c, {
        s: 0.004,
        edge: 0,
      });
    }
  };

  // ---- Backdrop: moon, clouds, far hills
  cell("back", 1.72, 1.02, 560, (_, w) => {
    piece(circle(0.3, 0.66, 0.275, 5), "#f0b552");
    piece(circle(0.3, 0.66, 0.225, 9), "#f7cf78", { s: 0.006 });
    const cloud = (x: number, y: number, k: number, c: string) =>
      piece(
        blob(
          [
            [x - 0.24 * k, y - 0.03 * k],
            [x - 0.2 * k, y + 0.05 * k],
            [x - 0.08 * k, y + 0.06 * k],
            [x - 0.02 * k, y + 0.13 * k],
            [x + 0.1 * k, y + 0.1 * k],
            [x + 0.14 * k, y + 0.04 * k],
            [x + 0.26 * k, y + 0.02 * k],
            [x + 0.22 * k, y - 0.04 * k],
          ],
          0,
          2,
        ),
        c,
      );
    piece(ridge(w / 2, 0.33, [0.02, 0.16, 0.05, 0.2, 0.27, 0.12, 0.16, 0.03]), "#7d8f95");
    piece(ridge(w / 2, 0.2, [0.12, 0.06, 0.19, 0.1, 0.06, 0.15, 0.2, 0.1]), "#5a7780");
    cloud(0.47, 0.58, 1, "#fbeed6");
    cloud(-0.33, 0.56, 0.8, "#f6e2c2");
    piece(ridge(w / 2, 0.08, [0.1, 0.17, 0.08, 0.06, 0.1, 0.05, 0.13, 0.15]), "#3f6069");
  });
  // ---- Autumn wood with a clearing in the middle
  cell("wood", 1.7, 0.84, 600, (_, w) => {
    const G = ["#2f5b57", "#3a6d64", "#45796c"],
      R = ["#c5532e", "#ab4024", "#f0b07a"],
      O = ["#e08e35", "#c97422", "#fbdd9e"],
      Y = ["#e8b44c", "#d09a35", "#fff0c0"];
    pine(-0.66, 0.74, 0.3, G, 3);
    pine(0.7, 0.8, 0.3, G, 8);
    pine(-0.29, 0.5, 0.2, G, 6);
    pine(0.3, 0.46, 0.19, G, 11);
    lollipop(-0.47, 0.3, 0.165, R, 4);
    lollipop(0.5, 0.28, 0.16, O, 7);
    lollipop(-0.79, 0.2, 0.1, Y, 9);
    piece(ridge(w / 2, 0.06, [0.1, 0.08, 0.05, 0.02, 0.02, 0.04, 0.09, 0.11]), "#8a7a3c");
  });
  cell("bush", 1.66, 0.42, 640, (_, w) => {
    const O = ["#d9772e", "#bd5f1f", "#f8cf92"],
      Y = ["#eebf5b", "#d8a340", "#fff2cc"];
    lollipop(-0.68, 0.16, 0.1, Y, 14);
    lollipop(0.72, 0.17, 0.105, ["#b9472b", "#9c361f", "#f0a883"], 15);
    lollipop(-0.52, 0.1, 0.07, O, 17);
    piece(ridge(w / 2, 0.03, [0.12, 0.1, 0.05, 0.015, 0.01, 0.015, 0.06, 0.13]), "#6f7a3a");
    fern(-0.36, 0.03, 0.2, 1.95, "#4b6a3a");
    fern(0.42, 0.05, 0.19, 1.15, "#4b6a3a");
    grass(-0.6, 0.1, 0.12, "#8c9a4a", 2);
    grass(0.6, 0.09, 0.12, "#8c9a4a", 5);
  });
  // ---- Foreground strip
  cell("front", 1.6, 0.3, 700, (_, w) => {
    fern(-0.62, 0.02, 0.23, 1.35, "#2f5148");
    fern(0.63, 0.02, 0.22, 1.8, "#2f5148");
    mushroom(-0.45, 0.05, 0.06, "#c23f2c");
    mushroom(-0.355, 0.03, 0.038, "#c23f2c");
    mushroom(0.47, 0.035, 0.045, "#d9822e");
    grass(-0.73, 0.04, 0.16, "#5a7a45", 3);
    grass(0.74, 0.04, 0.17, "#5a7a45", 7);
    grass(-0.22, 0.01, 0.08, "#6d8a4c", 4);
    grass(0.27, 0.01, 0.08, "#6d8a4c", 9);
    piece(ridge(w / 2, 0.012, [0.05, 0.05, 0.04, 0.02, 0.012, 0.02, 0.04, 0.05]), "#40613f");
  });
  // ---- Printed pages: paper meadow, a path, fallen leaves
  cell("page", 2.06, 1.44, 480, (g, w, h) => {
    g.fillStyle = "#f3e6c9";
    g.fillRect(-w, 0, w * 2, h);
    const m = blob(
      [
        [-0.95, 0.1],
        [-0.98, 0.7],
        [-0.8, 1.3],
        [-0.2, 1.36],
        [0.4, 1.3],
        [0.92, 1.34],
        [0.97, 0.7],
        [0.93, 0.12],
        [0.3, 0.06],
        [-0.4, 0.09],
      ],
      0.06,
      4,
    );
    piece(m, "#a9a45a", { s: 0, edge: 0 });
    g.save();
    g.clip(m);
    piece(
      blob(
        [
          [-1, 0.9],
          [-0.5, 1.05],
          [0.2, 0.9],
          [0.9, 1.1],
          [1.1, 1.6],
          [-1.1, 1.6],
        ],
        0,
        2,
      ),
      "#8d8c48",
      { s: 0, edge: 0 },
    );
    piece(
      blob(
        [
          [-0.16, -0.1],
          [0.2, -0.1],
          [0.14, 0.3],
          [-0.06, 0.6],
          [0.12, 0.9],
          [0.06, 1.2],
          [-0.04, 1.2],
          [-0.03, 0.9],
          [-0.22, 0.6],
          [-0.03, 0.3],
        ],
        0,
        3,
      ),
      "#e3cd98",
      { s: 0, edge: 0.4 },
    );
    const r = random(21);
    for (let i = 0; i < 60; i++) {
      const x = (r() - 0.5) * 1.85,
        y = 0.12 + r() * 1.1;
      piece(
        leaf(x, y, 0.035 + r() * 0.03, 0.012, r() * 6.3),
        ["#c5532e", "#e08e35", "#eebf5b", "#6f7a3a"][i % 4],
        { s: 0, edge: 0 },
      );
    }
    g.restore();
    g.strokeStyle = "rgba(120,80,40,.5)";
    g.lineWidth = 0.004;
    g.strokeRect(-w / 2 + 0.035, 0.035, w - 0.07, h - 0.07);
  });
  cell("cover", 1.08, 1.5, 300, (g, w, h) => {
    g.fillStyle = "#7b2f24";
    g.fillRect(-w, 0, 2 * w, h);
    g.strokeStyle = "#dcae5c";
    g.lineWidth = 0.012;
    g.strokeRect(-w / 2 + 0.07, 0.07, w - 0.14, h - 0.14);
    g.lineWidth = 0.005;
    g.strokeRect(-w / 2 + 0.1, 0.1, w - 0.2, h - 0.2);
    g.fillStyle = "#e6bd6c";
    g.save();
    g.translate(0, 0.8);
    const cranes: Point[][] = [
      [
        [-0.3, 0.1],
        [-0.02, -0.12],
        [-0.1, 0.02],
      ],
      [
        [-0.02, -0.12],
        [0.12, 0.26],
        [-0.08, 0.03],
      ],
      [
        [-0.02, -0.12],
        [0.05, 0.06],
        [0.32, 0.16],
      ],
      [
        [-0.3, 0.1],
        [-0.36, 0.04],
        [-0.24, 0.06],
      ],
    ];
    for (const p of cranes) g.fill(poly(p));
    g.restore();
  });
  // ---- The fox. Units: about .62 tall.
  const FO = "#d8672c",
    FD = "#b84f1e",
    CR = "#fbecd0",
    DK = "#4a2a20";
  cell("tail", 0.5, 0.56, 900, () => {
    const t = blob(
      [
        [0.02, 0.02],
        [0.12, 0.03],
        [0.22, 0.14],
        [0.235, 0.3],
        [0.17, 0.44],
        [0.04, 0.53],
        [-0.06, 0.5],
        [0.0, 0.4],
        [0.02, 0.28],
        [-0.02, 0.15],
      ],
      0,
      1,
    );
    piece(t, FD);
    g.save();
    g.clip(t);
    piece(
      blob(
        [
          [-0.2, 0.36],
          [-0.04, 0.41],
          [0.05, 0.36],
          [0.13, 0.41],
          [0.3, 0.4],
          [0.3, 0.7],
          [-0.2, 0.7],
        ],
        0.02,
        3,
      ),
      CR,
    );
    g.restore();
  });
  cell("body", 0.5, 0.5, 900, () => {
    const b = blob(
      [
        [-0.13, -0.03],
        [-0.15, 0.1],
        [-0.12, 0.3],
        [-0.03, 0.43],
        [0.06, 0.4],
        [0.14, 0.25],
        [0.2, 0.1],
        [0.2, -0.03],
      ],
      0,
      1,
    );
    piece(b, FO);
    g.save();
    g.clip(b);
    piece(
      blob(
        [
          [0.05, -0.06],
          [0.02, 0.1],
          [0.1, 0.2],
          [0.2, 0.17],
          [0.26, -0.06],
        ],
        0,
        1,
      ),
      FD,
      { edge: 0.35 },
    );
    g.restore();
    piece(
      blob(
        [
          [-0.115, 0.36],
          [-0.12, 0.22],
          [-0.055, 0.1],
          [-0.02, 0.1],
          [0.03, 0.24],
          [0.01, 0.38],
        ],
        0,
        2,
      ),
      CR,
    );
    piece(
      blob(
        [
          [-0.125, -0.03],
          [-0.12, 0.12],
          [-0.075, 0.17],
          [-0.045, 0.1],
          [-0.045, -0.03],
        ],
        0,
        2,
      ),
      FO,
    );
    piece(
      blob(
        [
          [-0.035, -0.03],
          [-0.035, 0.1],
          [0.0, 0.16],
          [0.03, 0.1],
          [0.035, -0.03],
        ],
        0,
        2,
      ),
      FO,
    );
    for (const x of [-0.09, 0.0])
      piece(
        blob(
          [
            [x - 0.045, -0.02],
            [x - 0.045, 0.035],
            [x, 0.05],
            [x + 0.04, 0.035],
            [x + 0.04, -0.02],
          ],
          0,
          1,
        ),
        DK,
        { s: 0.004 },
      );
  });
  const head = (left: boolean, right: boolean) => () => {
    for (const s of [-1, 1]) {
      piece(
        poly([
          [s * 0.06, 0.27],
          [s * 0.2, 0.25],
          [s * 0.185, 0.45],
        ]),
        FD,
        { s: 0.008 },
      );
      piece(
        poly([
          [s * 0.095, 0.28],
          [s * 0.175, 0.27],
          [s * 0.17, 0.385],
        ]),
        DK,
        { s: 0.004, edge: 0.2 },
      );
    }
    const f = blob(
      [
        [0, 0.335],
        [0.12, 0.32],
        [0.23, 0.2],
        [0.19, 0.1],
        [0.07, 0.035],
        [0, 0.0],
        [-0.07, 0.035],
        [-0.19, 0.1],
        [-0.23, 0.2],
        [-0.12, 0.32],
      ],
      0,
      1,
    );
    piece(f, FO);
    g.save();
    g.clip(f);
    for (const s of [-1, 1])
      piece(
        blob(
          [
            [s * 0.015, 0.1],
            [s * 0.09, 0.2],
            [s * 0.2, 0.2],
            [s * 0.28, 0.12],
            [s * 0.2, -0.02],
            [s * 0.0, -0.04],
          ],
          0,
          1,
        ),
        CR,
        { s: 0.008 },
      );
    g.restore();
    piece(
      blob(
        [
          [-0.034, 0.05],
          [0, 0.062],
          [0.034, 0.05],
          [0.02, 0.018],
          [0, 0.008],
          [-0.02, 0.018],
        ],
        0,
        1,
      ),
      "#2c1712",
      { s: 0.005, edge: 0 },
    );
    for (const [s, open] of [
      [-1, left],
      [1, right],
    ] as const)
      if (open) {
        piece(circle(s * 0.092, 0.168, 0.026), "#2c1712", { s: 0, edge: 0 });
        g.fillStyle = "#fff6e2";
        g.beginPath();
        g.arc(s * 0.092 - 0.008, 0.177, 0.0075, 0, 7);
        g.fill();
      } else {
        g.strokeStyle = "#2c1712";
        g.lineWidth = 0.009;
        g.lineCap = "round";
        g.beginPath();
        g.arc(s * 0.092, 0.178, 0.028, Math.PI * 1.12, Math.PI * 1.88);
        g.stroke();
      }
    g.fillStyle = "rgba(214,90,60,.35)";
    for (const s of [-1, 1]) {
      g.beginPath();
      g.arc(s * 0.15, 0.115, 0.025, 0, 7);
      g.fill();
    }
  };
  cell("head", 0.5, 0.47, 950, head(true, true));
  cell("headShut", 0.5, 0.47, 950, head(false, false));
  cell("headWink", 0.5, 0.47, 950, head(true, false));
  // ---- Papers the crane is folded from
  const waves = (base: string, light: string, line: string) => (g: Pen) => {
    g.fillStyle = base;
    g.fillRect(-1, 0, 2, 1);
    const R = 0.05;
    for (let r = 22; r >= -1; r--)
      for (let c = -11; c <= 11; c++) {
        const x = (c + (r & 1 ? 0.5 : 0)) * R * 2,
          y = r * R;
        g.fillStyle = (r + c) % 3 ? base : light;
        g.beginPath();
        g.arc(x, y, R, 0, 7);
        g.fill();
        g.strokeStyle = line;
        for (const [q, w] of [
          [0.97, 0.0052],
          [0.64, 0.0036],
          [0.32, 0.0036],
        ] as const) {
          g.lineWidth = w;
          g.beginPath();
          g.arc(x, y, R * q, 0, 7);
          g.stroke();
        }
      }
  };
  cell("plainPaper", 1, 1, 200, (g) => {
    g.fillStyle = accent;
    g.fillRect(-1, 0, 2, 1);
  });
  cell("wavePaper", 1, 1, 520, waves("#2f5f86", "#3a7099", "rgba(240,206,140,.85)"));
  cell("goldPaper", 1, 1, 420, waves("#cf7d22", "#dd9234", "rgba(255,232,170,.9)"));
  // The unprinted side keeps the marks of every fold, one map per model.
  for (const model of ["bird", "crane"] as const)
    cell(`${model}Creases`, 1, 1, 420, (g) => {
      g.fillStyle = "#f4e6c7";
      g.fillRect(-1, 0, 2, 1);
      g.lineCap = "round";
      const { uv, creases } = origami[model];
      for (const [a, b] of creases)
        for (const [color, shift] of [
          ["rgba(120,84,48,.5)", 0],
          ["rgba(255,252,240,.9)", 0.004],
        ] as const) {
          g.strokeStyle = color;
          g.lineWidth = 0.0042;
          g.beginPath();
          g.moveTo(uv[a][0] - 0.5 + shift, 1 - uv[a][1] + shift);
          g.lineTo(uv[b][0] - 0.5 + shift, 1 - uv[b][1] + shift);
          g.stroke();
        }
    });
  // ---- The name, cut out of one strip so the letters hold together
  cell("title", 1.78, 0.5, 560, (g, w) => {
    g.font = '700 .4px "Alegreya Variable", Alegreya, Georgia, serif';
    g.textBaseline = "alphabetic";
    g.lineJoin = "round";
    const fold = g.measureText("Fold").width,
      x = -(fold + g.measureText("wink").width) / 2;
    const letters = (ink: string | null) => {
      g.save();
      g.scale(1, -1);
      if (ink) {
        g.fillStyle = ink;
        g.fillText("Fold", x, -0.09);
        g.fillStyle = accent;
        g.fillText("wink", x + fold, -0.09);
      } else {
        g.strokeStyle = "#fbf0d8";
        g.lineWidth = 0.055;
        g.strokeText("Fold", x, -0.09);
        g.strokeText("wink", x + fold, -0.09);
      }
      g.restore();
    };
    piece(ridge(w / 2, 0.02, [0.05, 0.055, 0.05, 0.045, 0.045, 0.05, 0.055, 0.05]), "#fbf0d8", {
      s: 0,
      edge: 0,
    });
    letters(null);
    letters("#4a2c20");
  });
  cell("plain", 0.06, 0.06, 420, () => {
    g.fillStyle = "#fff";
    g.fillRect(-1, -1, 3, 3);
  });
  return { canvas, rects };
}
