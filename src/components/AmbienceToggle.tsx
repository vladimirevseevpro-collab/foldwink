import { useSoundSettings } from "../audio/useSound";
import { useT } from "../i18n/useLanguage";
import { FoldwinkIcon } from "./FoldwinkIcon";

/** Room tone on / off. Hidden while all sound is muted. */
export function AmbienceToggle() {
  const { muted, ambience, toggleAmbience } = useSoundSettings();
  const t = useT();
  if (muted) return null;
  return (
    <button
      type="button"
      onClick={toggleAmbience}
      aria-pressed={ambience}
      data-testid="ambience-toggle"
      className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs text-muted transition-colors hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
    >
      <span aria-hidden="true">
        {ambience ? <FoldwinkIcon name="ambience" size={14} /> : "×"}
      </span>
      <span>{ambience ? t.settings.ambienceOn : t.settings.ambienceOff}</span>
    </button>
  );
}
