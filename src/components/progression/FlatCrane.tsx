import { useRef } from "react";
import { companionStage, craneFold } from "../../progression/companion";
import { companionMesh } from "../../progression/figures/meshes";
import { hexToRgb, paintFigure } from "../../progression/figures/paint";
import { PaperCanvas, type PaperFrame } from "./PaperCanvas";

interface Props {
  folds: number;
  /** When given, the crane visibly folds from this many folds up to `folds`. */
  from?: number;
  size: number;
  /** Changing this value makes the crane flutter. */
  flutterKey?: number;
}

const GROW_DELAY_MS = 350;
const GROW_MS = 1400;
const FLUTTER_MS = 900;

/** The crane drawn flat, for browsers without WebGL 2. */
export function FlatCrane({ folds, from, size, flutterKey = 0 }: Props) {
  const born = useRef<number | null>(null);
  const flutter = useRef({ key: flutterKey, at: -Infinity });

  const draw = ({ ctx, time, accent, look }: PaperFrame) => {
    const still = time === 0;
    born.current ??= time;
    if (flutter.current.key !== flutterKey) flutter.current = { key: flutterKey, at: time };

    let current = folds;
    if (from !== undefined && !still) {
      const t = Math.min(1, Math.max(0, (time - born.current - GROW_DELAY_MS) / GROW_MS));
      current = from + (folds - from) * (1 - Math.pow(1 - t, 3));
    }
    const fold = craneFold(current);
    const stage = companionStage(current);
    const excitement = Math.max(0, 1 - (time - flutter.current.at) / FLUTTER_MS);
    const breath = still ? 0 : Math.sin(time / 1300);
    const beat = stage >= 3 ? Math.sin(time / 420) * 0.32 : breath * 0.07;
    const flap = still ? 0.35 : 0.35 + beat + Math.sin(time / 55) * 0.35 * excitement;
    const lift = stage >= 3 && !still ? Math.sin(time / 840) * 0.07 : 0;
    const color = hexToRgb(accent, [226, 122, 91]);
    // The flat sheet is seen from above; the bird is seen from the side.
    const tilt = 0.95 - fold * 0.6;
    const yaw = 0.5 + look * 0.45 * fold + breath * 0.05;

    ctx.save();
    // A soft contact shadow keeps the figure on the desk.
    ctx.fillStyle = "rgba(0,0,0,0.26)";
    ctx.beginPath();
    ctx.ellipse(0, 0.42 + fold * 0.2, 0.8 - lift * 2, 0.13, 0, 0, Math.PI * 2);
    ctx.fill();

    const glow = stage >= 5 ? 0.75 + breath * 0.15 : 0;
    if (glow > 0) {
      const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, 1.5);
      halo.addColorStop(0, `rgba(255,214,140,${0.42 * glow})`);
      halo.addColorStop(1, "rgba(255,214,140,0)");
      ctx.fillStyle = halo;
      ctx.fillRect(-1.56, -1.56, 3.12, 3.12);
    }
    if (stage >= 6) {
      for (let i = 0; i < 5; i += 1) {
        const angle = (still ? 0 : time / 4200) + (i * Math.PI * 2) / 5;
        ctx.save();
        ctx.translate(Math.cos(angle) * 1.2, Math.sin(angle) * 0.42 - 0.55);
        ctx.scale(0.17, 0.17);
        paintFigure(ctx, companionMesh(1, Math.sin(time / 160 + i) * 0.7), {
          color,
          yaw: -angle,
          tilt: 0.3,
          glow: 0.5,
        });
        ctx.restore();
      }
    }
    ctx.translate(0, fold * 0.12 - lift);
    paintFigure(ctx, companionMesh(fold, flap), {
      color,
      yaw,
      tilt,
      glow,
      pattern: stage >= 4,
    });
    ctx.restore();
  };

  return <PaperCanvas size={size} draw={draw} />;
}
