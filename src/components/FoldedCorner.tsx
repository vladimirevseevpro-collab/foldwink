interface Props {
  className?: string;
}

/** The shared Foldwink signature: a lifted proofing-ink corner with a small wink slit and 2.5D shadow. */
export function FoldedCorner({ className = "" }: Props) {
  return (
    <span
      className={`pointer-events-none absolute right-0 top-0 fw-corner h-[17px] w-[17px] sm:h-[24px] sm:w-[24px] ${className}`}
      aria-hidden="true"
    >
      <span className="fw-corner-flap absolute inset-0" />
    </span>
  );
}
