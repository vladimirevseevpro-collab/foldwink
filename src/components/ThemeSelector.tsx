import { useState, useEffect, useRef } from "react";
import { THEMES, loadTheme, saveTheme, type DeskTheme } from "../styles/themes";
import { useGameStore } from "../game/state/appStore";
import { useLang } from "../i18n/useLanguage";
import { useFeedback } from "../feedback/useFeedback";
import { isSupporter } from "../monetization/supporter";
import { Button } from "./Button";
import { DialogShell } from "./DialogShell";

const COPY = {
  en: { choose: "Choose a desk", done: "Stay here" },
  ru: { choose: "Выбрать стол", done: "Остаться здесь" },
  de: { choose: "Schreibtisch wählen", done: "Hier bleiben" },
};

const thumb = (id: DeskTheme) => `${import.meta.env.BASE_URL}desk/${id}/thumb.webp`;

export function ThemeSelector() {
  const [currentTheme, setCurrentTheme] = useState<DeskTheme>(loadTheme);
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const stats = useGameStore((s) => s.stats);
  const lang = useLang();
  const feedback = useFeedback();
  const copy = COPY[lang];
  const supporter = isSupporter();
  const solvedCount = stats.solvedPuzzleIds.length;
  const activeTheme = THEMES.find((t) => t.id === currentTheme) ?? THEMES[0];

  useEffect(() => {
    saveTheme(currentTheme);
  }, [currentTheme]);

  const handleSelect = (themeId: DeskTheme, isLocked: boolean) => {
    if (isLocked) return;
    setCurrentTheme(themeId);
    saveTheme(themeId);
    feedback("select");
  };

  const getLabel = (theme: (typeof THEMES)[number]) => {
    if (lang === "ru") return theme.labelRu;
    if (lang === "de") return theme.labelDe;
    return theme.labelEn;
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen(true)}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        title={getLabel(activeTheme)}
        aria-label={copy.choose}
        className="fw-switch fw-theme-trigger"
        data-testid="theme-trigger"
        style={{ backgroundImage: `url(${thumb(activeTheme.id)})` }}
      />
      {isOpen && (
        <DialogShell
          onClose={() => setIsOpen(false)}
          titleId="theme-title"
          testId="theme-dialog"
          surface="bare"
          panelClassName="fw-themes"
        >
          <h2 id="theme-title" className="sr-only">
            {copy.choose}
          </h2>
          <div className="fw-theme-grid" role="radiogroup" aria-labelledby="theme-title">
            {THEMES.map((theme) => {
              const isLocked = !supporter && solvedCount < theme.unlockSolvedCount;
              return (
                <button
                  key={theme.id}
                  type="button"
                  role="radio"
                  aria-checked={currentTheme === theme.id}
                  disabled={isLocked}
                  onClick={() => handleSelect(theme.id, isLocked)}
                  className="fw-theme-photo"
                  data-testid={`theme-${theme.id}`}
                >
                  <span
                    className="fw-theme-view"
                    style={{
                      backgroundImage: `url(${thumb(theme.id)})`,
                      ["--swatch" as string]: theme.paletteColor,
                    }}
                    aria-hidden="true"
                  >
                    <i />
                    <i />
                    <i />
                    <i />
                  </span>
                  <span className="fw-hand">{getLabel(theme)}</span>
                  {isLocked && (
                    <span className="fw-theme-locked">
                      {solvedCount}/{theme.unlockSolvedCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <Button className="mt-5 w-full" onClick={() => setIsOpen(false)}>
            {copy.done}
          </Button>
        </DialogShell>
      )}
    </>
  );
}
