/**
 * Object Name : FlatOwl.tsx
 * Description : The Owl drawn flat
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 01.01.2027
 *
 * Purpose:
 * For browsers without WebGL 2, in the same facets as the flat Fox.
 */
import { useRef } from "react";
import { rotate } from "../../fx/crane";
import { owlMesh } from "../../progression/figures/meshes";
import { paintFigure } from "../../progression/figures/paint";
import { PaperCanvas, type PaperFrame } from "./PaperCanvas";

interface Props {
  size: number;
  /** 0 = wide awake, 1 = asleep. */
  sleep?: number;
  /** 0 = in the light, 1 = a silhouette. */
  shadow?: number;
}

const OWL_COLOR = [176, 132, 84] as const;
const EYE_INK = "#2c1712";

export function FlatOwl({ size, sleep = 0, shadow = 0 }: Props) {
  const shown = useRef(sleep);

  const draw = ({ ctx, time, look }: PaperFrame) => {
    const still = time === 0;
    shown.current = still ? sleep : shown.current + (sleep - shown.current) * 0.07;
    const drowsy = shown.current;
    const alive = 1 - drowsy;
    const breath = still ? 0 : Math.sin(time / 1300);
    const yaw = (look * 0.45 + breath * 0.05) * alive;
    const tilt = breath * 0.02 * alive;
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath();
    ctx.ellipse(0, 1.02, 0.66, 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(0, 0.05);
    paintFigure(ctx, owlMesh(drowsy), { color: OWL_COLOR, yaw, tilt, shadow });

    // The lids come down step by step, so the eyes tell how the fight is going.
    const blink = !still && time % 4700 < 130 ? 0 : 1;
    const open = Math.max(0, 1 - drowsy * 1.15) * blink;
    ctx.lineCap = "round";
    ctx.lineWidth = 0.045;
    ctx.strokeStyle = ctx.fillStyle = shadow > 0 ? "#f3d489" : EYE_INK;
    for (const side of [-1, 1]) {
      const [x, y] = rotate([side * 0.25, -0.42 + drowsy * 0.16, 0.3], yaw, 0, tilt);
      ctx.beginPath();
      if (open > 0.08) {
        ctx.ellipse(x, y, 0.115, 0.115 * open, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff6df";
        ctx.beginPath();
        ctx.arc(x + 0.035, y - 0.04 * open, 0.03 * open, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = ctx.strokeStyle;
      } else {
        ctx.arc(x, y - 0.03, 0.11, Math.PI * 0.12, Math.PI * 0.88);
        ctx.stroke();
      }
    }
    ctx.restore();
  };

  return <PaperCanvas size={size} draw={draw} />;
}
