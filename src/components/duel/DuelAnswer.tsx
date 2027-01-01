/**
 * Object Name : DuelAnswer.tsx
 * Description : A friend answered the challenge
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 01.01.2027
 *
 * Purpose:
 * Opened by the link that comes back from a duel: nothing to play, only the two
 * games to compare.
 */
import type { DuelSide } from "../../game/engine/duel";
import type { Puzzle } from "../../game/types/puzzle";
import { useProgressionStrings } from "../../i18n/progressionStrings";
import { Button } from "../Button";
import { DialogShell } from "../DialogShell";
import { DuelComparison } from "./DuelComparison";

interface Props {
  puzzle: Puzzle;
  mine: DuelSide;
  friend: DuelSide;
  onClose: () => void;
}

export function DuelAnswer({ puzzle, mine, friend, onClose }: Props) {
  const s = useProgressionStrings();
  return (
    <DialogShell
      onClose={onClose}
      titleId="duel-answer-title"
      testId="duel-answer"
      panelClassName="max-w-md p-5 text-center"
    >
      <h2 id="duel-answer-title" className="text-sm text-muted">
        {s.duelAnswerTitle}: {puzzle.title}
      </h2>
      <DuelComparison puzzle={puzzle} mine={mine} friend={friend} />
      <Button className="mt-1 w-full" onClick={onClose}>
        {s.toDesk}
      </Button>
    </DialogShell>
  );
}
