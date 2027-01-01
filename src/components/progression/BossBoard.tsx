/**
 * Object Name : BossBoard.tsx
 * Description : The sixteen cards of a boss fight
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 01.01.2027
 *
 * Purpose:
 * One board for every boss: found groups on top, the cards, the mistakes and the
 * controls. The bosses keep their own rule and only tell it what to show.
 */
import { SOLVED_COLOR_CLASSES } from "../../game/solvedColors";
import { useT } from "../../i18n/useLanguage";
import { useProgressionStrings } from "../../i18n/progressionStrings";
import { Button } from "../Button";
import { Card } from "../Card";
import { Grid } from "../Grid";
import { MistakesDots } from "../MistakesDots";

export type BossFlash = "correct" | "wrong" | "one-away" | null;

interface Layer {
  groups: readonly { id: string; label: string; items: readonly string[] }[];
}

interface Props {
  label: string;
  layer: Layer;
  /** Changes with every new board, so its cards are new ones. */
  boardKey: string;
  /** Deal the cards out instead of just showing them. */
  deal: boolean;
  order: readonly string[];
  selection: readonly string[];
  solvedIds: readonly string[];
  mistakes: number;
  flash: BossFlash;
  frozen: boolean;
  lost: boolean;
  /** Shown while no guess needs a comment. */
  message: string;
  turning: boolean;
  turnMs: number;
  retryTestId: string;
  onToggle: (word: string) => void;
  onSubmit: () => void;
  onClear: () => void;
  onShuffle: () => void;
  onRetry: () => void;
}

export function shuffled<T>(items: readonly T[]): T[] {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

/** Which found group a word belongs to, or -1. */
export function solvedGroupIndex(
  layer: Layer,
  solvedIds: readonly string[],
  word: string,
): number {
  return layer.groups.findIndex(
    (group) => solvedIds.includes(group.id) && group.items.includes(word),
  );
}

export function BossBoard(props: Props) {
  const { layer, solvedIds, selection, flash, frozen, lost } = props;
  const t = useT();
  const s = useProgressionStrings();
  const comment =
    flash === "one-away" ? t.game.oneAway : flash === "wrong" ? t.game.incorrectGroup : null;

  return (
    <>
      <div className="mb-2 flex min-h-6 flex-wrap justify-center gap-1.5">
        {solvedIds.map((id) => {
          const index = layer.groups.findIndex((group) => group.id === id);
          return (
            <span
              key={id}
              className={`rounded-md px-2 py-1 text-[11px] font-bold leading-none ${SOLVED_COLOR_CLASSES[index]}`}
            >
              {layer.groups[index].label}
            </span>
          );
        })}
      </div>

      <div
        className="transition-transform ease-in motion-reduce:transition-none"
        style={{
          transitionDuration: `${props.turnMs}ms`,
          transform: props.turning ? "perspective(900px) rotateY(88deg)" : undefined,
        }}
      >
        <Grid label={props.label} shake={flash === "wrong" || flash === "one-away"}>
          {props.order.map((word, index) => {
            const group = solvedGroupIndex(layer, solvedIds, word);
            const solved = group >= 0;
            return (
              <Card
                key={`${props.boardKey}:${word}`}
                value={word}
                state={solved ? "solved" : selection.includes(word) ? "selected" : "idle"}
                solvedColorIndex={solved ? group : 0}
                solvedIndex={index % 4}
                dealIndex={props.deal ? index : undefined}
                solvedAria={word}
                disabled={solved || frozen}
                onClick={() => props.onToggle(word)}
              />
            );
          })}
        </Grid>
      </div>

      <p className="flex min-h-9 items-center justify-center text-sm text-muted" role="status">
        {comment ?? props.message}
      </p>

      {lost ? (
        <Button className="w-full" onClick={props.onRetry} data-testid={props.retryTestId}>
          {s.foxRetry}
        </Button>
      ) : (
        <>
          <div className="mb-3 flex justify-center">
            <MistakesDots used={props.mistakes} oneAwayLast={flash === "one-away"} />
          </div>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="icon"
              onClick={props.onShuffle}
              disabled={frozen}
              aria-label={t.game.shuffle}
            >
              <span aria-hidden="true">⇄</span>
            </Button>
            <Button
              variant="secondary"
              className="whitespace-nowrap !px-3 !text-sm"
              onClick={props.onClear}
              disabled={frozen || selection.length === 0}
            >
              {t.game.clear}
            </Button>
            <Button
              className="flex-1"
              onClick={props.onSubmit}
              disabled={frozen || selection.length !== 4}
            >
              {t.game.submit}
            </Button>
          </div>
        </>
      )}
    </>
  );
}
