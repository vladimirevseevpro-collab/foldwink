import { FoldwinkIcon, type FoldwinkIconName } from "./FoldwinkIcon";

interface Props {
  icon: FoldwinkIconName;
  on: boolean;
  label: string;
  onClick: () => void;
  testId?: string;
}

/** A round switch that is only its picture; a pencil stroke crosses it out when off. */
export function IconToggle({ icon, on, label, onClick, testId }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      title={label}
      className="fw-switch"
      data-testid={testId}
    >
      <FoldwinkIcon name={icon} size={20} />
      {!on && (
        <svg viewBox="0 0 24 24" className="fw-switch-off" aria-hidden="true">
          <path d="M5 19 19 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )}
      <span className="sr-only">{label}</span>
    </button>
  );
}
