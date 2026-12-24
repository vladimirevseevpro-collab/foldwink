import { useRef } from "react";
import { foxMesh } from "../../progression/figures/meshes";
import { paintFigure } from "../../progression/figures/paint";
import { PaperCanvas, type PaperFrame } from "./PaperCanvas";

interface Props {
  size: number;
  /** 0 = folded fox, 1 = smoothed-out sheet. */
  unfold?: number;
  /** 0 = in the light, 1 = a silhouette. */
  shadow?: number;
}

const FOX_COLOR = [206, 96, 52] as const;

/** The fox drawn flat, for browsers without WebGL 2. */
export function FlatFox({ size, unfold = 0, shadow = 0 }: Props) {
  const shown = useRef(unfold);

  const draw = ({ ctx, time, look }: PaperFrame) => {
    const still = time === 0;
    shown.current = still ? unfold : shown.current + (unfold - shown.current) * 0.07;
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
    ctx.restore();
  };

  return <PaperCanvas size={size} draw={draw} />;
}
