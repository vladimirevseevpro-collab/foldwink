import { forwardRef, type ReactNode } from "react";

export type DeskObjectName = "ledger" | "passport" | "stone" | "letter";

interface Props {
  name: DeskObjectName;
  label: string;
  onClick: () => void;
  testId?: string;
  badge?: ReactNode;
}

const ART: Record<DeskObjectName, ReactNode> = {
  ledger: (
    <>
      <path d="M13 9h42a4 4 0 0 1 4 4v42a4 4 0 0 1-4 4H13z" fill="#e9dcb9" />
      <path d="M13 11h44v2H13zM13 55h44v2H13z" fill="#b9a677" />
      <path d="M10 6h42a4 4 0 0 1 4 4v42a4 4 0 0 1-4 4H10z" fill="var(--theme-accent-border)" />
      <path d="M10 6h7v50h-7z" fill="#000" fillOpacity=".28" />
      <path d="M25 17h23v13H25z" fill="#fbf3e0" />
      <path d="M29 26v-4M33 26v-6M37 26v-3M41 26v-7" stroke="#6b4a2e" strokeWidth="2" />
      <path d="M44 6h5v26l-2.5-3-2.5 3z" fill="#e6bf6a" />
    </>
  ),
  passport: (
    <>
      <path d="M14 7h36a4 4 0 0 1 4 4v44a4 4 0 0 1-4 4H14z" fill="#efe3c4" />
      <path d="M11 5h37a4 4 0 0 1 4 4v44a4 4 0 0 1-4 4H11z" fill="var(--theme-accent-depth)" />
      <path d="M11 5h4v52h-4z" fill="#000" fillOpacity=".3" />
      <g fill="none" stroke="#ecc878" strokeWidth="1.5">
        <circle cx="33" cy="26" r="10" />
        <path d="m23 24 8 3 3-10 2 9 7-3-6 7-5 5-2-5-5 1 6-4" fill="#ecc878" stroke="none" />
        <path d="M24 44h18M27 48h12" />
      </g>
    </>
  ),
  stone: (
    <>
      <ellipse cx="33" cy="53" rx="25" ry="7" fill="#000" fillOpacity=".3" />
      <ellipse cx="32" cy="46" rx="24" ry="10" fill="#7b7469" />
      <ellipse cx="31" cy="43" rx="20" ry="6" fill="#a39b8d" />
      <ellipse cx="34" cy="32" rx="17" ry="8" fill="#8d8478" />
      <ellipse cx="33" cy="29.5" rx="14" ry="5" fill="#b8b0a1" />
      <ellipse cx="31" cy="18" rx="10" ry="6" fill="#a09687" />
      <ellipse cx="30" cy="16" rx="8" ry="3.6" fill="#d0c8b8" />
    </>
  ),
  letter: (
    <>
      <path d="M5 14h54v38H5z" fill="#cdb98c" />
      <path d="M5 12h54v37H5z" fill="#f4e8cd" />
      <path d="M5 49 26 29M59 49 38 29" stroke="#bfa877" strokeWidth="1.3" />
      <path d="M5 12h54L32 36z" fill="#fbf3e0" stroke="#c9b487" strokeWidth="1.2" />
      <path
        d="M32 24c5-.4 9 3 9.5 8 .4 6-4 9.5-9.5 9.5S22 38 22.5 32c.5-5 4.5-7.6 9.5-8Z"
        fill="#2b2523"
      />
      <path
        d="M27 30a6.5 6.5 0 0 1 8-2.5"
        stroke="#fff"
        strokeOpacity=".5"
        strokeWidth="1.5"
        fill="none"
      />
      <path d="m29 30 6 6M35 30l-6 6" stroke="#8a7f78" strokeWidth="1.6" />
    </>
  ),
};

/** Something lying on the desk that opens when touched. */
export const DeskObject = forwardRef<HTMLButtonElement, Props>(function DeskObject(
  { name, label, onClick, testId, badge },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      className="fw-object"
      data-object={name}
      onClick={onClick}
      data-testid={testId}
    >
      <svg viewBox="0 0 64 64" width="62" height="62" aria-hidden="true" focusable="false">
        {ART[name]}
      </svg>
      <span>
        {label}
        {badge}
      </span>
    </button>
  );
});
