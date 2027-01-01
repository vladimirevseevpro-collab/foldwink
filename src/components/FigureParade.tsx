/**
 * Object Name : FigureParade
 * Description : The four figures of a solved puzzle dancing to its tune
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 01.01.2027
 * Purpose:
 * After a win the figures of all four groups spring up on the result screen and
 * bob on the beat while the whole tune plays, then they rest.
 */
import { STEP_S, TUNE_STEPS } from "../audio/melody";
import { motifForGroup } from "../figures/motifs";
import { figureMesh } from "../figures/shapes";
import type { Puzzle } from "../game/types/puzzle";
import { hexToRgb, paintFigure } from "../progression/figures/paint";
import { SOLVED_PAPER } from "../game/solvedColors";
import { PaperCanvas } from "./progression/PaperCanvas";
import { useRef } from "react";

const SIZE = 72;
/** The tune starts this long after the win; part of it passes on the board. */
const TUNE_DELAY_S = 0.4;
const DANCE_S = TUNE_DELAY_S + TUNE_STEPS * STEP_S;

const clamp = (x: number) => Math.max(0, Math.min(1, x));

function Dancer({ group, index }: { group: Puzzle["groups"][number]; index: number }) {
  const born = useRef(0);
  const motif = motifForGroup(group);
  const color = hexToRgb(SOLVED_PAPER[index % SOLVED_PAPER.length], [243, 203, 101]);
  return (
    <PaperCanvas
      size={SIZE}
      draw={({ ctx, time, look }) => {
        born.current ||= time;
        const still = time === 0;
        const t = still ? 99 : (time - born.current) / 1000;
        const p = clamp((t - 0.15 - index * 0.13) / 0.45);
        if (p === 0) return;
        // Springs a little past its size, like a card that pops out of a page.
        const grow = 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2;
        const dance = t < DANCE_S ? clamp((DANCE_S - t) / 1.5) : 0;
        const beat = ((t - TUNE_DELAY_S) / (STEP_S * 2)) * Math.PI + index * 0.5;
        const hop = Math.abs(Math.sin(beat)) * 0.2 * dance;
        ctx.fillStyle = `rgba(0,0,0,${0.3 * grow * (1 - hop)})`;
        ctx.beginPath();
        ctx.ellipse(0, 1.16, 0.72 * grow, 0.1, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.translate(0, 1.08 - hop);
        ctx.scale(grow, grow * (1 + (hop - 0.1 * dance) * 0.25));
        ctx.translate(0, -1);
        ctx.rotate(Math.cos(beat) * 0.1 * dance);
        paintFigure(ctx, figureMesh(motif, still ? 0.3 : t), {
          color,
          yaw: 0.35 + look * 0.5,
          tilt: 0.18,
        });
      }}
    />
  );
}

export function FigureParade({ puzzle }: { puzzle: Puzzle }) {
  return (
    <div className="flex justify-center" aria-hidden="true" data-testid="figure-parade">
      {puzzle.groups.map((group, index) => (
        <Dancer key={group.id} group={group} index={index} />
      ))}
    </div>
  );
}
