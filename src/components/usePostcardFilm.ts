/**
 * Object Name : usePostcardFilm
 * Description : Records the living postcard while the share sheet shows it
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 01.01.2027
 * Purpose:
 * The film plays once in the share sheet and is ready to send when it ends.
 * After a loss, with reduced motion, or where the browser cannot draw or
 * record it, the state stays "none" and the picture is used.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { useTune } from "../audio/useSound";
import { useLivingFigures } from "../figures/bookFigures";
import { useGameStore } from "../game/state/appStore";
import { loadArchivistProfile } from "../progression/archivistProfile";
import { filmFormat, filmPainter, recordFilm } from "../share/postcardFilm";
import type { ShareCardOptions } from "../share/shareCard";
import { canRenderPaper, loadPaperStage } from "./progression/paperStage";

type FilmState = "none" | "recording" | "ready";

const canFilm = (card: ShareCardOptions) =>
  card.result === "win" &&
  !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches &&
  filmFormat() !== null &&
  canRenderPaper();

export function usePostcardFilm(card: ShareCardOptions) {
  const puzzleId = useGameStore((state) => state.puzzle?.id ?? "");
  const solved = useGameStore((state) => state.stats.solvedPuzzleIds);
  // Figures of this very puzzle would give its themes away.
  const [earlier] = useState(() => solved.filter((id) => id !== puzzleId));
  const figures = useLivingFigures(earlier);
  const figuresRef = useRef(figures);
  figuresRef.current = figures;
  const tune = useTune(puzzleId);
  const first = useRef({ card, tune });
  const [state, setState] = useState<FilmState>(() => (canFilm(card) ? "recording" : "none"));
  const [film, setFilm] = useState<{ blob: Blob; url: string } | null>(null);
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const canvasRef = useCallback((element: HTMLCanvasElement | null) => {
    if (element) setCanvas(element);
  }, []);

  useEffect(() => {
    if (!canvas) return;
    const stop = new AbortController();
    const film = async () => {
      const stage = await loadPaperStage();
      if (!stage || stop.signal.aborted) return null;
      const paint = await filmPainter(stage, {
        card: first.current.card,
        folds: loadArchivistProfile().xp,
        get figures() {
          return figuresRef.current;
        },
      });
      if (stop.signal.aborted) return null;
      return recordFilm(canvas, paint, first.current.tune.record(), stop.signal);
    };
    void film()
      .catch(() => null)
      .then((blob) => {
        if (stop.signal.aborted) return;
        if (blob) setFilm({ blob, url: URL.createObjectURL(blob) });
        setState(blob ? "ready" : "none");
      });
    return () => stop.abort();
  }, [canvas]);

  const url = film?.url ?? null;
  useEffect(() => {
    if (url) return () => URL.revokeObjectURL(url);
  }, [url]);

  return { state, blob: film?.blob ?? null, url, canvasRef };
}
