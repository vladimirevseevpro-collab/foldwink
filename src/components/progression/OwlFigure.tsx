/**
 * Object Name : OwlFigure.tsx
 * Description : The Owl of chapter two
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 01.01.2027
 *
 * Purpose:
 * The one place that decides how the Owl is drawn. Every group found makes it a
 * little sleepier.
 */
import { useRef } from "react";
import { FlatOwl } from "./FlatOwl";
import { usePaper } from "./paperStage";
import { PopupCanvas } from "./PopupCanvas";

interface Props {
  size: number;
  /** 0 = wide awake, 1 = asleep. */
  sleep: number;
}

export function OwlFigure({ size, sleep }: Props) {
  const paper = usePaper();
  const shown = useRef(sleep);
  if (!paper) return <FlatOwl size={size} sleep={sleep} />;
  return (
    <PopupCanvas
      width={size}
      height={size}
      view={(time, look, still) => {
        shown.current = still ? sleep : shown.current + (sleep - shown.current) * 0.06;
        const settling = Math.abs(sleep - shown.current) > 0.005;
        return { kind: "owl", time, look, joy: 0, sleep: shown.current, smooth: settling };
      }}
    />
  );
}
