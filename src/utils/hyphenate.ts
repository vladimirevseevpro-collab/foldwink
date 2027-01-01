/**
 * Finds a readable place to break a long word in two. Browsers only hyphenate
 * when they ship a dictionary for the language, which desktop Chrome often
 * does not, so cards bring their own small rule: never strand fewer than three
 * letters, and start the second line with a consonant that leads a vowel.
 */
const VOWELS = /[aeiouyäöüáéíóúàèâêîôûаеёиоуыэюя]/iu;
const NEVER_FIRST = /[ьъйы]/iu;
/** Letters that sound as one; a break may stand before them, never inside. */
const CLUSTERS = [
  "sch",
  "ch",
  "ck",
  "ph",
  "th",
  "sh",
  "qu",
  "st",
  "sp",
  "pr",
  "tr",
  "br",
  "gr",
  "kr",
  "fr",
  "dr",
  "bl",
  "gl",
  "kl",
  "pl",
  "fl",
];
const MIN_PART = 3;

export function hyphenationPoints(word: string): number[] {
  const letters = Array.from(word);
  const lower = letters.map((ch) => ch.toLowerCase());
  const points: number[] = [];
  for (let i = MIN_PART; i <= letters.length - MIN_PART; i += 1) {
    if (!/\p{L}/u.test(letters[i - 1]) || !/\p{L}/u.test(letters[i])) continue;
    if (VOWELS.test(lower[i]) || NEVER_FIRST.test(lower[i])) continue;
    const rest = lower.slice(i).join("");
    const cluster = CLUSTERS.find((c) => rest.startsWith(c));
    const onset = cluster?.length ?? 1;
    if (!lower[i + onset] || !VOWELS.test(lower[i + onset])) continue;
    const splitsCluster = CLUSTERS.some((c) =>
      Array.from({ length: c.length - 1 }, (_, k) => k + 1).some(
        (k) => lower.slice(i - k, i - k + c.length).join("") === c,
      ),
    );
    if (splitsCluster) continue;
    if (!lower.slice(0, i).some((ch) => VOWELS.test(ch))) continue;
    points.push(i);
  }
  return points;
}

/** The point that leaves the shorter longest half, or null when none exists. */
export function bestHyphenation(word: string): [string, string] | null {
  const letters = Array.from(word);
  let best: number | null = null;
  for (const point of hyphenationPoints(word)) {
    // The first half also carries the hyphen.
    const longest = (p: number) => Math.max(p + 1, letters.length - p);
    if (best === null || longest(point) < longest(best)) best = point;
  }
  if (best === null) return null;
  return [letters.slice(0, best).join(""), letters.slice(best).join("")];
}
