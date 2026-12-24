import type { RewardReceipt } from "../../game/application/rewardPolicy";
import { useProgressionStrings } from "../../i18n/progressionStrings";
import { companionForm, companionStage, foldsAround } from "../../progression/companion";
import type { ArchivistProfile } from "../../progression/types";
import { CompanionCrane } from "./CompanionCrane";

interface Props {
  receipt: RewardReceipt;
  profile: ArchivistProfile;
  isWin: boolean;
}

/** What the finished game left in the paper: the crane folds a little further. */
export function FoldsEarned({ receipt, profile, isWin }: Props) {
  const s = useProgressionStrings();
  const gained = receipt.awarded ? receipt.xpGained : 0;
  if (gained === 0 && !isWin) return null;

  const { before, after } = foldsAround(profile, receipt);
  const grew = companionStage(after) > companionStage(before);

  return (
    <div
      className={`mt-3 flex items-center gap-3 rounded-xl fw-panel px-4 py-2 ${grew ? "fw-panel-accent" : ""}`}
      data-testid="result-reward-receipt"
    >
      <div className="shrink-0">
        <CompanionCrane folds={after} from={before} size={92} />
      </div>
      {gained > 0 ? (
        <div className="text-left">
          <div className="text-lg font-bold text-accent">+{s.folds(gained)}</div>
          {grew && (
            <div className="mt-0.5 text-sm text-text">
              {s.newForm}: <strong>{s.forms[companionForm(after).id]}</strong>
            </div>
          )}
        </div>
      ) : (
        <p className="text-left text-xs leading-relaxed text-muted">
          {receipt.reason === "already-consumed" || receipt.awarded
            ? s.alreadyCounted
            : s.notCounted}
        </p>
      )}
    </div>
  );
}
