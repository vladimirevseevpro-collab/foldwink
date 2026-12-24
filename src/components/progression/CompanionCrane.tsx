import { useRef } from "react";
import { birdPose, growthPose } from "../../popup/growth";
import { FlatCrane } from "./FlatCrane";
import { usePaper } from "./paperStage";
import { PopupCanvas } from "./PopupCanvas";

interface Props {
  folds: number;
  /** When given, the crane visibly folds from this many folds up to `folds`. */
  from?: number;
  size: number;
}

const GROW_DELAY = 0.35;
const GROW = 1.9;
const CHEER = 1.1;

/** The player's crane on its own, folded from one real sheet. */
export function CompanionCrane({ folds, from, size }: Props) {
  const paper = usePaper();
  const start = useRef(from ?? folds).current;
  if (!paper) return <FlatCrane folds={folds} from={from} size={size} />;
  return (
    <PopupCanvas
      width={size}
      height={size}
      view={(time, look, still) => {
        const t = still || start === folds ? 1 : (time - GROW_DELAY) / GROW;
        const eased = t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
        const cheer = start === folds || still ? 0 : 1 - (t - 1) * (GROW / CHEER);
        return {
          kind: "bird",
          time,
          look,
          smooth: t < 1,
          joy: t < 1 ? 0 : Math.max(0, Math.min(1, cheer)),
          bird: eased < 1 ? growthPose(start, folds, eased) : birdPose(folds),
        };
      }}
    />
  );
}
