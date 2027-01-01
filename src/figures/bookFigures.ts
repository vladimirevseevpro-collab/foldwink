/**
 * Object Name : bookFigures
 * Description : Figures from solved puzzles that live in the pop-up book
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 01.01.2027
 * Purpose:
 * The book shows figures folded in the latest solved puzzles. They follow from
 * the saved list of solved puzzles, so nothing extra is stored on the device.
 */
import { useEffect, useState } from "react";
import { SOLVED_PAPER } from "../game/solvedColors";
import { hexToRgb } from "../progression/figures/paint";
import { motifFromCode, type Motif } from "./motifs";

export interface LivingFigure {
  motif: Motif;
  color: readonly [number, number, number];
}

/** Puzzle id to four figure letters, in the order of its groups. */
export type FigureMap = Readonly<Record<string, string>>;

const ROOM = 6;
const PAPERS = SOLVED_PAPER.map((hex) => {
  const [r, g, b] = hexToRgb(hex, [243, 203, 101]);
  return [r / 255, g / 255, b / 255] as const;
});

/**
 * The newest figures first, every kind once. The crane is left out: the
 * player's own crane already stands in the book.
 */
export function livingFigures(solved: readonly string[], map: FigureMap): LivingFigure[] {
  const figures: LivingFigure[] = [];
  const seen = new Set<Motif>(["crane"]);
  for (let i = solved.length - 1; i >= 0 && figures.length < ROOM; i--)
    [...(map[solved[i]] ?? "")].forEach((code, group) => {
      const motif = motifFromCode(code);
      if (seen.has(motif) || figures.length >= ROOM) return;
      seen.add(motif);
      figures.push({ motif, color: PAPERS[group % PAPERS.length] });
    });
  return figures;
}

let loading: Promise<FigureMap> | null = null;

function loadMap(): Promise<FigureMap> {
  loading ??= fetch(`${import.meta.env.BASE_URL}runtime-content/v1/figures.json`)
    .then((response) => (response.ok ? (response.json() as Promise<FigureMap>) : {}))
    .catch(() => {
      // Offline without the map: an emptier book now, another try next time.
      loading = null;
      return {};
    });
  return loading;
}

/** Empty until the map has arrived. */
export function useLivingFigures(solved: readonly string[]): readonly LivingFigure[] {
  const [map, setMap] = useState<FigureMap | null>(null);
  const any = solved.length > 0;
  useEffect(() => {
    if (!any) return;
    let alive = true;
    void loadMap().then((loaded) => alive && setMap(loaded));
    return () => {
      alive = false;
    };
  }, [any]);
  const [figures, setFigures] = useState<readonly LivingFigure[]>([]);
  useEffect(() => {
    if (map) setFigures(livingFigures(solved, map));
  }, [map, solved]);
  return figures;
}
