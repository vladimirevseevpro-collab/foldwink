/** Golden-ratio scatter: even, repeatable and free of visible rows. */
const MOTES = Array.from({ length: 11 }, (_, i) => ({
  left: `${(i * 61.8 + 7) % 100}%`,
  top: `${(i * 38.2 + 11) % 100}%`,
  animationDelay: `${-((i * 5.3) % 17)}s`,
  animationDuration: `${13 + ((i * 3.7) % 9)}s`,
  scale: `${0.45 + ((i * 0.37) % 0.75)}`,
}));

/**
 * Dust in the lamp light, fireflies at midnight. CSS keyframes only, so an idle
 * board schedules no JavaScript frames; the look per theme is in craft.css.
 */
export function DeskAtmosphere() {
  return (
    <>
      {MOTES.map((style) => (
        <span key={style.left} className="fw-mote" style={style} />
      ))}
    </>
  );
}
