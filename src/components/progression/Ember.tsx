import "../../styles/ember.css";
import { useProgressionStrings } from "../../i18n/progressionStrings";

export type EmberState = "ready" | "armed" | "spent";

export function EmberMark({ state }: { state: EmberState }) {
  return <span className="fw-ember" data-state={state} aria-hidden="true" />;
}

interface Props {
  state: EmberState;
  onToggle: () => void;
}

/** Touch the ember, then a word: another word of its group warms up too. */
export function EmberButton({ state, onToggle }: Props) {
  const s = useProgressionStrings();
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={state === "spent"}
      aria-pressed={state === "armed"}
      aria-label={state === "spent" ? s.warmthSpent : s.warmth}
      className="grid h-11 w-11 place-items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      data-testid="game-ember"
      data-state={state}
    >
      <EmberMark state={state} />
    </button>
  );
}
