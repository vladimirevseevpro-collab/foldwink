import type { ReactNode } from "react";

export interface Deck {
  id: "easy" | "medium" | "hard" | "champion";
  label: string;
  /** What a screen reader hears while the deck is still banded shut. */
  lockedLabel?: string;
  /** Wins still needed are drawn as empty pips on the paper band. */
  progress?: { done: number; of: number };
  /** A finite deck shows how much of it is solved. */
  tally?: { done: number; of: number };
  locked: boolean;
  onOpen: () => void;
}

/** One fold, two folds, a whole crane, a crown: the deeper the deck, the more folding. */
const MARKS: Record<Deck["id"], ReactNode> = {
  easy: <path d="M6 8h28v24H6zM6 8l28 24" />,
  medium: <path d="M20 4 36 20 20 36 4 20ZM20 4v32M4 20h32" />,
  hard: <path d="m3 14 13 6 6-15 3 14 12-5-10 11-7 9-4-8-9 2 7-8M16 20l4 14M25 19l-5 15" />,
  champion: <path d="M6 32 3 12l10 8 7-14 7 14 10-8-3 20ZM6 32l7-12 7 12 7-12 7 12M13 20h14" />,
};

/** Little stacks of cards on the desk. A locked one still has its paper band on. */
export function PracticeDecks({ decks }: { decks: readonly Deck[] }) {
  return (
    <div className="fw-decks" data-count={decks.length}>
      {decks.map((deck) => (
        <button
          key={deck.id}
          type="button"
          className="fw-deck"
          data-deck={deck.id}
          data-locked={deck.locked}
          aria-label={deck.locked ? deck.lockedLabel : undefined}
          disabled={deck.locked}
          onClick={deck.onOpen}
          data-testid={`menu-practice-${deck.id}`}
        >
          <span className="fw-deck-cards" aria-hidden="true">
            <span />
            <span />
            <span className="fw-deck-top">
              <svg viewBox="0 0 40 40" width="44" height="44">
                {MARKS[deck.id]}
              </svg>
            </span>
            {deck.locked && (
              <span className="fw-deck-band">
                {deck.progress &&
                  Array.from({ length: deck.progress.of }, (_, i) => (
                    <i key={i} data-on={i < (deck.progress?.done ?? 0)} />
                  ))}
              </span>
            )}
          </span>
          <span className="fw-deck-label">
            {deck.label}
            {deck.tally && !deck.locked && (
              <small>
                {deck.tally.done} / {deck.tally.of}
              </small>
            )}
          </span>
        </button>
      ))}
    </div>
  );
}
