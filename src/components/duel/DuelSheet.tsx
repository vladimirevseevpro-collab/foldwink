/**
 * Object Name : DuelSheet.tsx
 * Description : The end of a duel on the result screen
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 01.01.2027
 *
 * Purpose:
 * Lays both games on one sheet and sends the answer back, so that the friend can
 * compare too without playing the puzzle again.
 */
import { useState } from "react";
import { useFeedback } from "../../feedback/useFeedback";
import type { DuelSide } from "../../game/engine/duel";
import type { Puzzle } from "../../game/types/puzzle";
import { useProgressionStrings } from "../../i18n/progressionStrings";
import { sendLink } from "../../share/sendLink";
import { Button } from "../Button";
import { DuelComparison } from "./DuelComparison";

interface Props {
  puzzle: Puzzle;
  mine: DuelSide;
  friend: DuelSide;
  answerUrl?: string;
}

export function DuelSheet({ puzzle, mine, friend, answerUrl }: Props) {
  const s = useProgressionStrings();
  const feedback = useFeedback();
  const [sent, setSent] = useState<"copied" | "failed" | null>(null);

  const answer = async () => {
    if (!answerUrl) return;
    const outcome = await sendLink(s.duelReply(puzzle.title), answerUrl);
    if (outcome === "cancelled") return;
    setSent(outcome === "shared" ? null : outcome);
    feedback("submit");
  };

  return (
    <section
      className="fw-sheet mb-4 px-5 py-4 text-center"
      aria-label={s.duel}
      data-testid="duel-verdict-banner"
    >
      <DuelComparison puzzle={puzzle} mine={mine} friend={friend} />
      {answerUrl && (
        <Button
          variant="secondary"
          className="w-full"
          onClick={() => void answer()}
          data-testid="result-send-duel-response"
        >
          {s.duelAnswer}
        </Button>
      )}
      {sent === "copied" && (
        <p className="mt-2 text-sm" role="status">
          {s.duelCopied}
        </p>
      )}
      {sent === "failed" && (
        <input
          readOnly
          value={answerUrl}
          aria-label={s.duelAnswer}
          onFocus={(event) => event.currentTarget.select()}
          className="mt-2 w-full border-b border-line bg-transparent py-2 text-xs"
        />
      )}
    </section>
  );
}
