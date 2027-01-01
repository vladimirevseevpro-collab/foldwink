/**
 * Object Name : gridHit
 * Description : Finds which card cell a point on the board belongs to
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 01.01.2027
 * Purpose:
 * A card tilts, lifts and sinks under the finger, so its painted edge can slip
 * away in the middle of a tap. The cell it lies in never moves, and the gap
 * between two cards belongs to the nearer one.
 */
export interface Cell {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Index of the cell within `reach` px of the point, nearest first, or -1. */
export function cellAt(cells: readonly Cell[], x: number, y: number, reach: number): number {
  let best = -1;
  let bestDistance = Infinity;
  cells.forEach((cell, index) => {
    const dx = Math.max(cell.left - x, 0, x - cell.left - cell.width);
    const dy = Math.max(cell.top - y, 0, y - cell.top - cell.height);
    if (dx > reach || dy > reach) return;
    const distance = dx * dx + dy * dy;
    if (distance < bestDistance) {
      best = index;
      bestDistance = distance;
    }
  });
  return best;
}
