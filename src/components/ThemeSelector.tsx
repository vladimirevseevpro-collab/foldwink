import { useEffect, useState } from "react";
import { THEMES, loadTheme, saveTheme, type DeskTheme } from "../styles/themes";
import { useGameStore } from "../game/state/appStore";
import { useLang } from "../i18n/useLanguage";
import { useFeedback } from "../feedback/useFeedback";
import { isSupporter } from "../monetization/supporter";

const COPY = {
  en: { choose: "Choose a desk", locked: "solved puzzles" },
  ru: { choose: "Выбрать стол", locked: "решённых головоломок" },
  de: { choose: "Schreibtisch wählen", locked: "gelöste Rätsel" },
};

/** Snapshots of every desk, lying in the open: touch one and the room changes. */
export function ThemeSelector() {
  const [currentTheme, setCurrentTheme] = useState<DeskTheme>(loadTheme);
  const solvedCount = useGameStore((s) => s.stats.solvedPuzzleIds.length);
  const lang = useLang();
  const feedback = useFeedback();
  const supporter = isSupporter();

  useEffect(() => {
    saveTheme(currentTheme);
  }, [currentTheme]);

  return (
    <div className="fw-desks" role="group" aria-label={COPY[lang].choose} data-testid="themes">
      {THEMES.map((theme) => {
        const isLocked = !supporter && solvedCount < theme.unlockSolvedCount;
        const name =
          lang === "ru" ? theme.labelRu : lang === "de" ? theme.labelDe : theme.labelEn;
        const label = isLocked
          ? `${name}, ${solvedCount}/${theme.unlockSolvedCount} ${COPY[lang].locked}`
          : name;
        return (
          <button
            key={theme.id}
            type="button"
            aria-pressed={currentTheme === theme.id}
            aria-label={label}
            title={label}
            disabled={isLocked}
            onClick={() => {
              setCurrentTheme(theme.id);
              feedback("select");
            }}
            className="fw-desk-photo"
            data-testid={`theme-${theme.id}`}
          >
            <span
              style={
                isLocked
                  ? undefined
                  : {
                      backgroundImage: `url(${import.meta.env.BASE_URL}desk/${theme.id}/thumb.webp)`,
                    }
              }
              aria-hidden="true"
            >
              {isLocked && theme.unlockSolvedCount}
            </span>
          </button>
        );
      })}
    </div>
  );
}
