import { useHapticSettings } from "../haptics/useHaptics";
import { useT } from "../i18n/useLanguage";
import { IconToggle } from "./IconToggle";

export function HapticsToggle() {
  const { enabled, supported, toggle } = useHapticSettings();
  const t = useT();
  if (!supported) return null;
  return (
    <IconToggle
      icon="haptics"
      on={enabled}
      label={enabled ? t.settings.hapticsOn : t.settings.hapticsOff}
      onClick={toggle}
    />
  );
}
