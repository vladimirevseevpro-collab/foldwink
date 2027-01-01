/**
 * Object Name : Seam.tsx
 * Description : The Golden Seam on the game board
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 01.01.2027
 *
 * Purpose:
 * A cracked bowl mended with gold. It wakes up with the first mistake; touching
 * it mends that mistake.
 */
import "../../styles/seam.css";
import { useProgressionStrings } from "../../i18n/progressionStrings";

export type SeamState = "resting" | "ready" | "spent";

export function SeamMark({ state }: { state: SeamState }) {
  return (
    <svg className="fw-seam" data-state={state} viewBox="0 0 24 24" aria-hidden="true">
      <path className="fw-seam-bowl" d="M2.5 8h19c0 6.6-3.6 11-9.5 11S2.5 14.6 2.5 8Z" />
      <path className="fw-seam-line" d="m8.5 8 2.3 3.6-1.8 2.2 3.6 1.9-.8 3.3" />
      <path className="fw-seam-line" d="m10.8 11.6 4.7-1.1 1.8-2.5" />
    </svg>
  );
}

interface Props {
  state: SeamState;
  onMend: () => void;
}

export function SeamButton({ state, onMend }: Props) {
  const s = useProgressionStrings();
  return (
    <button
      type="button"
      onClick={onMend}
      disabled={state !== "ready"}
      aria-label={state === "spent" ? s.seamSpent : s.seam}
      className="grid h-11 w-11 place-items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      data-testid="game-seam"
      data-state={state}
    >
      <SeamMark state={state} />
    </button>
  );
}
