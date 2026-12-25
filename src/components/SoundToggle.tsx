import { useSoundSettings } from "../audio/useSound";
import { useT } from "../i18n/useLanguage";
import { IconToggle } from "./IconToggle";

export function SoundToggle() {
  const { muted, toggleMute } = useSoundSettings();
  const t = useT();
  return (
    <IconToggle
      icon="sound"
      on={!muted}
      label={muted ? t.settings.soundOff : t.settings.soundOn}
      onClick={toggleMute}
    />
  );
}
