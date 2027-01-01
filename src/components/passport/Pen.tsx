import { useId } from "react";

interface Props {
  nibId: string;
  /** Length in pixels; pens lie with the nib to the left. */
  length: number;
  className?: string;
}

interface Look {
  barrel: [string, string, string];
  nib: [string, string, string];
  ring: string;
}

const LOOKS: Record<string, Look> = {
  nib_brass: {
    barrel: ["#b27a4c", "#7a4524", "#3f2010"],
    nib: ["#ffe9ad", "#d2a244", "#7d5516"],
    ring: "#e6bf6a",
  },
  nib_obsidian: {
    barrel: ["#6d6a70", "#232126", "#08070a"],
    nib: ["#8d8a92", "#2f2d33", "#0c0b0e"],
    ring: "#8a7a5a",
  },
  nib_silver: {
    barrel: ["#7088a8", "#2c4260", "#121f33"],
    nib: ["#ffffff", "#b9c1c9", "#666f79"],
    ring: "#e3e8ec",
  },
  nib_glass: {
    barrel: ["#d9fff7", "#5fb9b4", "#2b6f7d"],
    nib: ["#f2fffb", "#93d8d0", "#3f8f96"],
    ring: "#d4f5ee",
  },
};

/** A dip pen: slit nib, ring, and a slender holder that tapers off. */
export function Pen({ nibId, length, className = "" }: Props) {
  const id = useId().replace(/:/g, "");
  const { barrel, nib, ring } = LOOKS[nibId] ?? LOOKS.nib_brass;
  const glass = nibId === "nib_glass";
  const stops = (colors: readonly string[]) =>
    colors.map((color, i) => <stop key={color} offset={[0.08, 0.5, 1][i]} stopColor={color} />);
  return (
    <svg
      viewBox="0 0 220 20"
      width={length}
      height={length / 11}
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={`${id}b`} x2="0" y2="1">
          {stops(barrel)}
        </linearGradient>
        <linearGradient id={`${id}n`} x2="0" y2="1">
          {stops(nib)}
        </linearGradient>
      </defs>
      <path
        d="M50 4.5C80 2 104 3 130 5c32 2.5 60 3.5 84 3.8 4 .2 4 2.2 0 2.4-24 .3-52 1.3-84 3.8-26 2-50 3-80 .5Z"
        fill={`url(#${id}b)`}
        opacity={glass ? 0.88 : 1}
      />
      {glass && (
        <path
          d="M56 14 72 4M72 15 90 4M90 15l18-11M108 15l18-10M126 14l18-8M146 13l16-6M166 12l14-4"
          stroke="#fff"
          strokeOpacity=".6"
          strokeWidth="1.6"
        />
      )}
      <path d="M66 5.6c30-1.6 56-.6 90 1.8" stroke="#fff" strokeOpacity=".45" fill="none" />
      <path d="M1 10C12 8 20 4.5 32 4h14v12H32C20 15.5 12 12 1 10Z" fill={`url(#${id}n)`} />
      <path d="M3 10h22" stroke="#000" strokeOpacity=".55" strokeWidth=".7" />
      <circle cx="26" cy="10" r="1.5" fill="#000" fillOpacity=".55" />
      <path d="M46 3.5h6v13h-6z" fill={ring} />
      <path d="M46 11h6v5.5h-6z" fill="#000" fillOpacity=".3" />
    </svg>
  );
}
