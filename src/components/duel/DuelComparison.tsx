/**
 * Object Name : DuelComparison.tsx
 * Description : Two games of one puzzle side by side
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 01.01.2027
 *
 * Purpose:
 * Shows the order in which both friends found the groups and where they went
 * wrong. Touching a move shows its words.
 */
import { useState } from "react";
import { duelOutcome, type DuelSide } from "../../game/engine/duel";
import { decodeMoves, type Move } from "../../game/engine/moves";
import { SOLVED_COLOR_CLASSES, SOLVED_GROUP_MARKERS } from "../../game/solvedColors";
import type { Puzzle } from "../../game/types/puzzle";
import { useProgressionStrings } from "../../i18n/progressionStrings";

interface Props {
  puzzle: Puzzle;
  mine: DuelSide;
  friend: DuelSide;
}

const words = (move: Move) => move.items.map((item) => item.word).join(", ");

export function DuelComparison({ puzzle, mine, friend }: Props) {
  const s = useProgressionStrings();
  const [shown, setShown] = useState<{ key: string; text: string } | null>(null);
  const outcome = duelOutcome(mine, friend);
  const sides = [
    { id: "me", name: s.duelYou, side: mine },
    { id: "friend", name: s.duelFriend, side: friend },
  ];

  return (
    <>
      <p className="fw-display text-xl font-bold" data-testid="duel-outcome">
        {outcome === "victory" ? s.duelWon : outcome === "defeat" ? s.duelLost : s.duelTie}
      </p>
      <div className="mt-3 grid grid-cols-2 gap-6">
        {sides.map(({ id, name, side }) => {
          const moves = side.moves === undefined ? null : decodeMoves(puzzle, side.moves);
          return (
            <section key={id} aria-label={name} data-testid={`duel-side-${id}`}>
              <h3 className="fw-hand text-2xl leading-none">{name}</h3>
              <p className="mt-1 min-h-8 text-xs leading-snug text-muted">
                {side.result === "win" ? s.duelMistakes(side.mistakesUsed) : s.duelUnsolved}
                {side.winkUsed && `, ${s.duelHelped}`}
              </p>
              {moves === null ? (
                <p className="text-xs text-muted">{s.duelNoMoves}</p>
              ) : (
                <ol>
                  {moves.map((move, index) => {
                    const key = `${id}:${index}`;
                    return (
                      <li key={key}>
                        <button
                          type="button"
                          className={`flex w-full rounded py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                            move.correct ? "" : "gap-1"
                          } ${shown && shown.key !== key ? "opacity-45" : ""}`}
                          onClick={() =>
                            setShown(shown?.key === key ? null : { key, text: words(move) })
                          }
                          aria-pressed={shown?.key === key}
                          aria-label={s.duelMove(words(move), move.correct)}
                          data-correct={move.correct}
                        >
                          {move.items.map(({ word, group }, place) => (
                            <span
                              key={word}
                              className={`grid h-6 flex-1 place-items-center text-[9px] transition-opacity ${SOLVED_COLOR_CLASSES[group]} ${
                                move.correct
                                  ? `${place === 0 ? "rounded-l-md" : "border-l-0"} ${place === 3 ? "rounded-r-md" : "border-r-0"}`
                                  : "rounded-sm"
                              }`}
                            >
                              {SOLVED_GROUP_MARKERS[group]}
                            </span>
                          ))}
                        </button>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
          );
        })}
      </div>
      <p
        className="mt-2 flex min-h-10 items-center justify-center text-sm leading-snug"
        aria-live="polite"
      >
        {shown?.text}
      </p>
    </>
  );
}
