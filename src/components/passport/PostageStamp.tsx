import type { ReactNode } from "react";

interface Props {
  motif: string;
  color: string;
  /** Printed in the corner like the value of a stamp. */
  value?: string;
  width: number;
  className?: string;
}

/** Two-tone linocut motifs on a 40 x 40 field; `currentColor` is the paper. */
const MOTIFS: Record<string, ReactNode> = {
  milestone_first_folio: (
    <>
      <path d="M11 6h13l6 6v22H11z" />
      <path d="M24 6v6h6" fill="var(--stamp)" fillOpacity=".55" />
      <path d="M15 18h11M15 23h11M15 28h7" stroke="var(--stamp)" strokeWidth="1.6" />
    </>
  ),
  milestone_five_notes: (
    <>
      <path d="m20 5 3 20h-6zM8 12l14 14-5 4zM32 12 18 26l5 4zM4 24l19 4-2 6zM36 24l-19 4 2 6z" />
      <circle cx="20" cy="30" r="4" fill="var(--stamp)" />
    </>
  ),
  milestone_ten_dispatches: (
    <>
      <path d="M5 11h30v20H5z" />
      <path
        d="m5 11 15 12 15-12M5 31l11-11M35 31 24 20"
        stroke="var(--stamp)"
        strokeWidth="1.8"
        fill="none"
      />
      <circle cx="20" cy="23" r="4" fill="var(--stamp)" />
    </>
  ),
  milestone_quarter_archive: (
    <>
      <path d="M8 5h24v31H8z" />
      <path
        d="M11 8h18v6H11zM11 17h18v6H11zM11 26h18v7H11z"
        fill="var(--stamp)"
        fillOpacity=".7"
      />
      <path d="M18 11h4M18 20h4M18 29.5h4" stroke="currentColor" strokeWidth="1.8" />
    </>
  ),
  milestone_bound_volume: (
    <>
      <path d="M20 11c-4-4-9-5-16-5v24c7 0 12 1 16 5 4-4 9-5 16-5V6c-7 0-12 1-16 5Z" />
      <path
        d="M20 11v24M8 12c4 .3 6 1 8 2M8 18c4 .3 6 1 8 2M32 12c-4 .3-6 1-8 2M32 18c-4 .3-6 1-8 2"
        stroke="var(--stamp)"
        strokeWidth="1.5"
        fill="none"
      />
    </>
  ),
  milestone_century_archive: (
    <>
      <circle cx="20" cy="17" r="12" fillOpacity=".45" />
      <path d="M3 13c9 0 13 4 16 9l4-14 5 11 9-2-9 6-6 9-5-5-9 4 5-8C10 21 7 17 3 13Z" />
      <path d="m19 22 9-3M19 22l3 10" stroke="var(--stamp)" strokeWidth="1.2" />
    </>
  ),
  stamp_morning_brew: (
    <>
      <path d="M8 16h20v8a9 9 0 0 1-9 9h-2a9 9 0 0 1-9-9z" />
      <path
        d="M28 18h3a4 4 0 0 1 0 9h-4M14 12c-3-3 3-4 0-8M21 12c-3-3 3-4 0-8"
        stroke="currentColor"
        strokeWidth="2"
        fill="none"
      />
    </>
  ),
  stamp_raven_seal: (
    <>
      <path d="M6 35C9 19 18 8 35 4c-1 16-10 25-24 26l-3 5z" />
      <path
        d="M10 31 27 13M15 25l-1-7M20 20l0-7M17 24l8-1M22 18l7-1"
        stroke="var(--stamp)"
        strokeWidth="1.4"
      />
    </>
  ),
  stamp_midori_compass: (
    <>
      <circle cx="20" cy="20" r="15" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="m20 3 4 13 13 4-13 4-4 13-4-13-13-4 13-4z" />
      <path d="M20 3v34l4-13 13-4H3" fill="var(--stamp)" fillOpacity=".35" />
    </>
  ),
  stamp_ink_well: (
    <>
      <path d="M12 16h16l5 17H7zM14 10h12v5H14z" />
      <path d="M11 25h18l2 6H9z" fill="var(--stamp)" fillOpacity=".7" />
      <path d="m21 10 9-7" stroke="currentColor" strokeWidth="2.4" />
    </>
  ),
  stamp_flawless_sun: (
    <>
      <circle cx="20" cy="22" r="8" />
      <path
        d="M20 4v7M7 9l5 6M33 9l-5 6M3 22h6M31 22h6"
        stroke="currentColor"
        strokeWidth="2.4"
      />
      <path d="M2 28h36v8H2z" />
      <path d="M8 32h24" stroke="var(--stamp)" strokeWidth="1.4" />
    </>
  ),
  stamp_iron_contract: (
    <>
      <path d="M9 4h22v24H9z" />
      <path d="M13 10h14M13 15h14M13 20h8" stroke="var(--stamp)" strokeWidth="1.5" />
      <circle cx="25" cy="28" r="7" stroke="var(--stamp)" strokeWidth="1.5" />
      <path d="m22 25 6 6M28 25l-6 6" stroke="var(--stamp)" strokeWidth="1.6" />
    </>
  ),
  stamp_gold_charter: (
    <>
      <path d="m5 30-1-18 9 7 7-13 7 13 9-7-1 18z" />
      <path d="M5 33h30" stroke="currentColor" strokeWidth="2.4" />
      <circle cx="20" cy="24" r="2.5" fill="var(--stamp)" />
    </>
  ),
  stamp_botanical_fern: (
    <>
      <path d="M20 37C19 24 20 14 24 4" stroke="currentColor" strokeWidth="1.8" fill="none" />
      <path d="M20 31c-7 0-11-3-13-8 7-1 11 2 13 8ZM20 31c6-1 10-4 12-9-7-1-11 3-12 9ZM20 22c-6 0-9-3-10-7 6-1 9 2 10 7ZM21 22c5-1 8-4 9-8-5 0-8 3-9 8ZM21 14c-4-1-6-3-6-6 4 0 6 2 6 6ZM22 13c4-1 6-3 7-6-4 0-6 2-7 6Z" />
    </>
  ),
  stamp_palimpsest: (
    <>
      <path d="M7 7h20v26H7z" fillOpacity=".55" />
      <path d="M13 5h20v26H13z" />
      <path
        d="M17 11h12M17 16h12M17 21h12M20 8v19M25 8v19"
        stroke="var(--stamp)"
        strokeWidth="1.2"
      />
    </>
  ),
};

/** A real postage stamp: perforated white edge, one printing ink, a value. */
export function PostageStamp({ motif, color, value, width, className = "" }: Props) {
  return (
    <span
      className={`fw-stamp ${className}`}
      style={{ width, ["--stamp" as string]: color }}
      aria-hidden="true"
    >
      <span className="fw-stamp-print">
        <svg
          viewBox="0 0 40 40"
          fill="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {MOTIFS[motif] ?? MOTIFS.milestone_first_folio}
        </svg>
        {value && <span className="fw-stamp-value fw-display">{value}</span>}
      </span>
    </span>
  );
}
