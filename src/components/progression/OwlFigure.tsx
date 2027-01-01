/**
 * Object Name : OwlFigure.tsx
 * Description : The Owl of chapter two
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 01.01.2027
 *
 * Purpose:
 * The one place that decides how the Owl is drawn. Every group found makes it a
 * little sleepier.
 */
import { FlatOwl } from "./FlatOwl";

interface Props {
  size: number;
  /** 0 = wide awake, 1 = asleep. */
  sleep: number;
}

export function OwlFigure({ size, sleep }: Props) {
  return <FlatOwl size={size} sleep={sleep} />;
}
