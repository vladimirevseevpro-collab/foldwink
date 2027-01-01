import { PaperRenderer, type Camera } from "./renderer";
import { birdPose, growthPose, type BirdPose } from "./growth";
import { hoursAt, type Hours } from "./hours";
import {
  bookAt,
  drawBird,
  drawBook,
  drawDrift,
  drawFigures,
  drawFox,
  drawGarland,
  drawLanterns,
  drawOwl,
  type BookFigure,
  type FoxPose,
  type OwlPose,
} from "./scene";
import { clamp01, DEG, mix, ramp, type Vec } from "./vec";

export { birdPose, growthPose };
export type { BookFigure };

/** Figures move on twelve poses a second, like puppets in a stop-motion film. */
export const POSES_PER_SECOND = 12;

/** Longest time the small trial picture may take. */
const SLOWEST_TRIAL_MS = 45;

interface Common {
  /** Seconds. */
  time: number;
  /** Where the player points, -1..1. */
  look: number;
  /** Redraw between poses too: something is opening or folding. */
  smooth?: boolean;
  /** 0..1: the crane is excited (touched, or something good happened). */
  joy: number;
  /** Time of day and season; the player's own clock by default. */
  hours?: Hours;
}

export interface BookView extends Common {
  kind: "book";
  open: number;
  bird: BirdPose;
  /** Missing until the fox has been heard of. */
  fox?: { near: number; asleep: boolean; startled: number; shy?: number; wink?: boolean };
  /** Missing until the owl has been heard of. */
  owl?: { near: number; asleep: boolean; startled: number };
  /** Figures of the latest solved groups that live on the pages. */
  figures?: readonly BookFigure[];
  /** The name of the game stands at the front instead of the grass. */
  title?: boolean;
  zoom?: number;
}

export interface BirdView extends Common {
  kind: "bird";
  bird: BirdPose;
}

export interface FoxView extends Common {
  kind: "fox";
  /** 0 = wide awake, 1 = asleep behind its tail. */
  sleep: number;
}

export interface OwlView extends Common {
  kind: "owl";
  /** 0 = wide awake, 1 = asleep on its branch. */
  sleep: number;
}

export type View = BookView | BirdView | FoxView | OwlView;

const FLAT = {
  origin: [0, 0, 0] as Vec,
  along: [-1, 0, 0] as Vec,
  normal: [0, 1, 0] as Vec,
};

function foxPose(k: number, near: number, shy: number, joy = 0): FoxPose {
  const wave = (speed: number, phase = 0) => Math.sin(k * speed + phase);
  const listening = wave(0.55, 1) > 0.8 ? 0.13 : 0;
  const blinking = k % 3.4 > 3.2 || k % 7.9 > 7.75;
  const calm = 1 - shy;
  return {
    near,
    shy,
    eyes: shy > 0.5 || blinking ? "shut" : "open",
    tail:
      (wave(2.1) * 0.1 + (wave(0.5) > 0.3 ? wave(4.6) * 0.04 : 0)) * calm + joy * wave(9) * 0.1,
    tilt: (wave(0.9) * 0.05 + listening) * calm,
    breath: wave(shy > 0.5 ? 1.1 : 1.6) * (shy > 0.5 ? 0.007 : 0.004),
  };
}

function owlPose(k: number, near: number, sleep: number, joy = 0): OwlPose {
  const wave = (speed: number, phase = 0) => Math.sin(k * speed + phase);
  const blinking = k % 4.1 > 3.9 || k % 9.3 > 9.1;
  // Owls turn the head almost upside down when something interests them.
  const curious = wave(0.42, 0.7) > 0.7 ? 0.55 : wave(0.37, 3) > 0.8 ? -0.4 : 0;
  const calm = 1 - sleep;
  return {
    near,
    sleep,
    eyes: sleep > 0.7 || blinking || (sleep > 0.35 && wave(1.3) > 0) ? "shut" : "open",
    tilt: (curious + wave(0.8) * 0.05) * calm + wave(0.5) * 0.1 * sleep,
    breath: wave(mix(1.7, 1, sleep)) * mix(0.006, 0.012, sleep),
    spread: joy * (0.6 + wave(14) * 0.4),
  };
}

function camera(width: number, height: number, view: View): Camera {
  const aspect = width / height;
  if (view.kind === "book") {
    const opened = ramp(0, 0.9, view.open);
    const far = Math.max(4, 4.6 / aspect) * (view.zoom ?? 1);
    const pitch = 29 * DEG;
    const middle = mix(-0.42, 0, opened) + view.look * 0.2;
    return {
      eye: [middle + view.look * 0.75, 0.3 + Math.sin(pitch) * far, Math.cos(pitch) * far],
      target: [middle, 0.27, 0],
    };
  }
  const pitch = (view.kind === "bird" ? 27 : 12) * DEG;
  const far = view.kind === "bird" && !view.bird.garland ? 1.9 : 1.95;
  const centre =
    view.kind === "fox" ? 0.36 : view.kind === "owl" ? 0.32 : 0.17 + view.bird.hover * 0.75;
  const target: Vec = [0, centre, 0];
  return {
    eye: [view.look * 0.5, target[1] + Math.sin(pitch) * far, Math.cos(pitch) * far],
    target,
  };
}

/** Lamp light around the glowing forms. */
function halo(ctx: CanvasRenderingContext2D, strength: number) {
  const { width, height } = ctx.canvas;
  const radius = Math.min(width, height) / 2;
  const light = ctx.createRadialGradient(
    width / 2,
    height / 2,
    0,
    width / 2,
    height / 2,
    radius,
  );
  light.addColorStop(0, `rgba(255,196,110,${strength})`);
  light.addColorStop(1, "rgba(255,196,110,0)");
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, width, height);
}

export class Stage {
  private accent = "";
  private constructor(private renderer: PaperRenderer) {}

  static async create(accent: string): Promise<Stage> {
    // The letters of the title are cut from the game's own typeface.
    await document.fonts?.load('700 40px "Alegreya Variable"').catch(() => []);
    const { season, night } = hoursAt(new Date());
    const stage = new Stage(new PaperRenderer({ accent, season, moon: night > 0.5 }));
    stage.accent = accent;
    stage.requireSpeed();
    return stage;
  }

  /** Throws on devices that would stutter, so the flat drawings take over. */
  private requireSpeed() {
    const trial = document.createElement("canvas");
    trial.width = 320;
    trial.height = 200;
    const ctx = trial.getContext("2d")!;
    const view: View = {
      kind: "book",
      time: 0,
      look: 0,
      joy: 0,
      open: 1,
      bird: birdPose(1_000),
    };
    // The first picture also uploads textures and compiles shaders.
    this.draw(ctx, view);
    this.renderer.finish();
    const start = performance.now();
    this.draw(ctx, view);
    this.renderer.finish();
    if (performance.now() - start > SLOWEST_TRIAL_MS) throw new Error("Too slow for paper");
  }

  get lost() {
    return this.renderer.lost;
  }

  /** Draws one view and copies it into a page canvas. */
  draw(target: CanvasRenderingContext2D, view: View, accent?: string) {
    const { renderer } = this;
    if (accent) this.accent = accent;
    const { season, night } = view.hours ?? hoursAt(new Date());
    renderer.setPrint({ accent: this.accent, season, moon: night > 0.5 });
    let lanterns: Vec[] = [];
    const { width, height } = target.canvas;
    const mesh = renderer.begin();
    const k = Math.floor(view.time * POSES_PER_SECOND + 0.001) / POSES_PER_SECOND;
    const wave = (speed: number, phase = 0) => Math.sin(k * speed + phase);
    const { joy } = view;

    if (view.kind === "book" || view.kind === "bird") {
      const { bird } = view;
      const flying = bird.hover > 0.1;
      const stretch = wave(0.6) > 0.72 ? wave(13) * 0.18 : 0;
      const motion = {
        flap:
          (bird.model === "bird" ? -0.05 : 0.22) +
          wave(1.7) * 0.06 +
          (flying ? wave(4.2) * 0.3 : stretch) +
          joy * wave(17) * 0.45,
        lift: joy * (0.07 + Math.abs(wave(7)) * 0.06) + (flying ? wave(1.7, 0.6) * 0.015 : 0),
        yaw: -0.42 + wave(0.45) * 0.08 - view.look * 0.25,
        tilt: wave(0.8) * 0.05 + joy * 0.12,
      };
      if (view.kind === "book") {
        const book = bookAt(view.open);
        drawBook(mesh, book, view.title);
        drawBird(mesh, book.left, view.open, bird, motion, { along: 0.45, depth: 0.2 });
        if (view.fox) {
          const { near, asleep, startled, shy = 0, wink } = view.fox;
          const pose = foxPose(k, near, Math.max(asleep ? 1 : 0, shy));
          pose.duck = startled;
          if (wink) pose.eyes = "wink";
          drawFox(mesh, book.right, view.open, pose);
        }
        if (view.owl) {
          const { near, asleep, startled } = view.owl;
          drawOwl(mesh, book.right, view.open, owlPose(k, near, asleep ? 1 : 0, startled));
        }
        if (view.figures) drawFigures(mesh, book, view.figures, k, joy);
        if (night > 0)
          lanterns = drawLanterns(mesh, book, k, night, (view.owl?.near ?? 0) > 0.5);
        drawDrift(mesh, season, k, view.open);
        if (bird.garland)
          drawGarland(mesh, bird, k, ramp(0.7, 1, view.open), [
            [-0.86, 1.02, -0.2],
            [-0.12, 0.98, -0.3],
            [0.88, 1.02, -0.2],
          ]);
      } else {
        drawBird(mesh, FLAT, 1, bird, motion, { along: 0, depth: 0 });
        if (bird.garland)
          drawGarland(mesh, bird, k, 1, [
            [-0.46, 0.86, -0.25],
            [0.46, 0.86, -0.25],
          ]);
      }
    } else if (view.kind === "owl") {
      const page = { ...FLAT, along: [1, 0, 0] as Vec, origin: [-0.84, -0.42, 0.3] as Vec };
      drawOwl(mesh, page, 1, owlPose(k, 1, clamp01(view.sleep), joy), 1.3);
    } else {
      const page = { ...FLAT, along: [1, 0, 0] as Vec, origin: [-0.45, 0, -0.16] as Vec };
      drawFox(mesh, page, 1, foxPose(k, 1, clamp01(view.sleep), joy));
    }

    const model = view.kind === "book" || view.kind === "bird" ? view.bird.model : "bird";
    renderer.render(
      width,
      height,
      camera(width, height, view),
      renderer.rects[`${model}Creases`],
      model === "crane" ? 0.85 : 0,
      // Single figures on a card stay in lamp light, whatever the hour.
      { night: view.kind === "book" ? night : 0, lanterns },
    );
    target.clearRect(0, 0, width, height);
    if (view.kind === "bird" && view.bird.glow > 0) halo(target, 0.5 + 0.03 * wave(1.3));
    const { canvas } = renderer;
    target.drawImage(canvas, 0, canvas.height - height, width, height, 0, 0, width, height);
  }
}
