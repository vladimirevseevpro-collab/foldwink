import { useState, useEffect, useRef } from "react";
import { THEMES, loadTheme, saveTheme, type DeskTheme } from "../styles/themes";
import { useGameStore } from "../game/state/appStore";
import { useLang } from "../i18n/useLanguage";
import { useFeedback } from "../feedback/useFeedback";
import { isSupporter } from "../monetization/supporter";

export function ThemeSelector() {
  const [currentTheme, setCurrentTheme] = useState<DeskTheme>(loadTheme);
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const stats = useGameStore((s) => s.stats);
  const lang = useLang();
  const feedback = useFeedback();
  const supporter = isSupporter();
  const solvedCount = stats.solvedPuzzleIds.length;
  const activeTheme = THEMES.find((t) => t.id === currentTheme) ?? THEMES[0];

  useEffect(() => {
    saveTheme(currentTheme);
  }, [currentTheme]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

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
    <div className="relative inline-block text-left">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-line text-xs text-muted hover:text-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
        aria-label={
          lang === "ru"
            ? "Выбрать оформление"
            : lang === "de"
              ? "Design wählen"
              : "Select desk theme"
        }
      >
        <span
          className="w-3 h-3 rounded-full border border-white/30 shrink-0 shadow-sm"
          style={{ backgroundColor: activeTheme.paletteColor }}
          aria-hidden="true"
        />
        <span className="hidden sm:inline">{getLabel(activeTheme)}</span>
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
            aria-hidden="true"
          />
          <div
            role="menu"
            className="fixed inset-x-4 bottom-20 mx-auto w-64 max-w-[calc(100vw-2rem)] sm:inset-x-auto sm:bottom-full sm:right-0 sm:mx-0 sm:mb-2 sm:absolute rounded-xl border border-line bg-surface p-3 shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="text-[11px] uppercase tracking-wider font-bold text-muted mb-2 px-1">
              {lang === "ru"
                ? "Атмосфера стола"
                : lang === "de"
                  ? "Schreibtisch-Atmosphäre"
                  : "Desk Atmosphere"}
            </div>
            <div className="space-y-1.5">
              {THEMES.map((theme) => {
                const isLocked = !supporter && solvedCount < theme.unlockSolvedCount;
                const isSelected = currentTheme === theme.id;

                return (
                  <button
                    key={theme.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={isSelected}
                    disabled={isLocked}
                    onClick={() => handleSelect(theme.id, isLocked)}
                    className={`w-full flex items-center justify-between p-2 rounded-lg border text-left text-xs font-medium transition-all ${
                      isSelected
                        ? "border-accent bg-surfaceHi text-text shadow-sm"
                        : isLocked
                          ? "border-transparent opacity-60 cursor-not-allowed text-muted"
                          : "border-transparent hover:bg-surfaceHi/60 text-text cursor-pointer"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-white/20 shrink-0"
                        style={{ backgroundColor: theme.paletteColor }}
                      />
                      <span>
                        {theme.icon} {getLabel(theme)}
                      </span>
                    </div>

                    {isLocked ? (
                      <span className="text-[10px] text-muted font-normal tabular-nums">
                        🔒 {solvedCount}/{theme.unlockSolvedCount}
                      </span>
                    ) : isSelected ? (
                      <span className="text-accent font-bold">✓</span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
