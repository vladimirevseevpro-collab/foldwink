/** Rules of the wordless first board: two groups of four and a gentle nudge. */

export interface FirstGroup {
  readonly label: string;
  readonly items: readonly [string, string, string, string];
}

/** Fixed deal of the eight cards: each row mixes both groups. */
export const FIRST_BOARD_ORDER = [0, 5, 2, 6, 4, 1, 7, 3] as const;

/** Nudge target that stands for the Submit button instead of a card. */
export const SUBMIT_NUDGE = "submit";

export function sameGroup(
  groups: readonly FirstGroup[],
  selected: readonly string[],
): FirstGroup | null {
  return (
    groups.find(
      (group) =>
        selected.length === group.items.length &&
        selected.every((item) => group.items.includes(item)),
    ) ?? null
  );
}

/**
 * What deserves a little light when the player hesitates: the next card of the
 * group they seem to be after, Submit once four are chosen, or, after a miss,
 * a card that does not belong.
 */
export function nextNudge(
  open: readonly FirstGroup[],
  selected: readonly string[],
  missed: boolean,
): string | null {
  if (open.length === 0) return null;
  const overlap = (group: FirstGroup) =>
    group.items.filter((item) => selected.includes(item)).length;
  const target = open.reduce((best, group) => (overlap(group) > overlap(best) ? group : best));
  if (selected.length === target.items.length) {
    if (!missed) return SUBMIT_NUDGE;
    return selected.find((item) => !target.items.includes(item)) ?? SUBMIT_NUDGE;
  }
  return target.items.find((item) => !selected.includes(item)) ?? null;
}
