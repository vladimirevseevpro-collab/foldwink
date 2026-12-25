import { useRef } from "react";
import { foxMesh } from "../../progression/figures/meshes";
import { paintFigure } from "../../progression/figures/paint";
import { PaperCanvas, type PaperFrame } from "./PaperCanvas";

interface Props {
  size: number;
  /** 0 = wide awake, 1 = curled up asleep. */
  sleep?: number;
  /** 0 = in the light, 1 = a silhouette. */
  shadow?: number;
}

const FOX_COLOR = [206, 96, 52] as const;

/** The fox drawn flat, for browsers without WebGL 2. */
export function FlatFox({ size, sleep = 0, shadow = 0 }: Props) {
  const shown = useRef(sleep);

  const draw = ({ ctx, time, look }: PaperFrame) => {
    const still = time === 0;
    shown.current = still ? sleep : shown.current + (sleep - shown.current) * 0.07;
    const alive = 1 - shown.current;
    const breath = still ? 0 : Math.sin(time / 1100);
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath();
    ctx.ellipse(0.1, 1.02, 0.9, 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(0, 0.05);
    paintFigure(ctx, foxMesh(shown.current), {
      color: FOX_COLOR,
      yaw: (look * 0.5 + breath * 0.06) * alive,
      tilt: breath * 0.02 * alive,
      shadow,
    });
    // Closed eyes appear once the head is down.
    ctx.globalAlpha = Math.max(0, shown.current * 4 - 3);
    ctx.strokeStyle = "#2c1712";
    ctx.lineWidth = 0.045;
    ctx.lineCap = "round";
    for (const x of [-0.5, -0.04]) {
      ctx.beginPath();
      ctx.arc(x, 0.26, 0.09, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
    }
    ctx.restore();
  };

  return <PaperCanvas size={size} draw={draw} />;
}
