import { useSoundSettings } from "../audio/useSound";
import { useT } from "../i18n/useLanguage";
import { IconToggle } from "./IconToggle";

/** Room tone on / off. Hidden while all sound is muted. */
export function AmbienceToggle() {
  const { muted, ambience, toggleAmbience } = useSoundSettings();
  const t = useT();
  if (muted) return null;
  return (
    <IconToggle
      icon="ambience"
      on={ambience}
      label={ambience ? t.settings.ambienceOn : t.settings.ambienceOff}
      onClick={toggleAmbience}
      testId="ambience-toggle"
    />
  );
}
