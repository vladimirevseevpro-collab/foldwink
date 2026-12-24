import { useRef } from "react";
import { FlatFox } from "./FlatFox";
import { usePaper } from "./paperStage";
import { PopupCanvas } from "./PopupCanvas";

interface Props {
  size: number;
  /** 0 = wide awake, 1 = asleep behind its tail. */
  sleep: number;
}

/** The fox of chapter one. Every group found makes it a little sleepier. */
export function FoxFigure({ size, sleep }: Props) {
  const paper = usePaper();
  const shown = useRef(sleep);
  if (!paper) return <FlatFox size={size} unfold={sleep} />;
  return (
    <PopupCanvas
      width={size}
      height={size}
      view={(time, look, still) => {
        shown.current = still ? sleep : shown.current + (sleep - shown.current) * 0.06;
        const settling = Math.abs(sleep - shown.current) > 0.005;
        return { kind: "fox", time, look, joy: 0, sleep: shown.current, smooth: settling };
      }}
    />
  );
}
