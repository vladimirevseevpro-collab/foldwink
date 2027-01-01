/**
 * Object Name : hours
 * Description : Time of day and season inside the pop-up book
 * Project     : Foldwink
 * Author      : Vladimir Evseev
 * Created On  : 01.01.2027
 * Purpose:
 * The book lives by the player's own clock: lanterns burn at night, paper snow
 * falls in winter. Only the device's local time is read, nothing is sent.
 */

export type Season = "winter" | "spring" | "summer" | "autumn";

export interface Hours {
  season: Season;
  /** 0 = daylight, 1 = deep night. */
  night: number;
}

const SEASONS: readonly Season[] = ["winter", "spring", "summer", "autumn"];

/** Places whose winter falls in July. */
const SOUTH =
  /^(?:Australia|Antarctica)\/|Auckland|Johannesburg|Harare|Maputo|Windhoek|Argentina|Buenos_Aires|Santiago|Montevideo|Asuncion|Sao_Paulo|La_Paz|Lima/u;

const localZone = (): string => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
  } catch {
    return "";
  }
};

const slope = (from: number, to: number, x: number) =>
  Math.max(0, Math.min(1, (x - from) / (to - from)));

export function hoursAt(date: Date, zone: string = localZone()): Hours {
  const month = (date.getMonth() + (SOUTH.test(zone) ? 6 : 0)) % 12;
  const season = SEASONS[Math.floor(((month + 1) % 12) / 3)];
  // Short days in winter, long ones in summer.
  const shift = season === "winter" ? 1.5 : season === "summer" ? -1 : 0;
  const hour = date.getHours() + date.getMinutes() / 60;
  const evening = slope(19 - shift, 21 - shift, hour);
  const morning = 1 - slope(5.5 + shift, 7 + shift, hour);
  return { season, night: Math.max(evening, morning) };
}
