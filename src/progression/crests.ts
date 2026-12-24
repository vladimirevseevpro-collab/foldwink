/** Seal crests on a 100 x 100 field; fill with the even-odd rule. */
export const CRESTS: Record<string, string> = {
  seal_raven:
    "M27 60c10-3 14-9 17-17 2-7 8-11 14-9 3 1 5 3 6 6l9 3-9 3c0 12-8 20-19 21l-5 8-3-1 2-7c-5 0-9-2-12-7Zm20-3c5 0 9-4 10-9-6 1-9 4-10 9Z",
  seal_compass:
    "m50 24 6 20 20 6-20 6-6 20-6-20-20-6 20-6 6-20Zm-15 11 7 5-2 2-5-7Zm30 0-5 7-2-2 7-5ZM35 65l5-7 2 2-7 5Zm30 0-7-5 2-2 5 7Z",
  seal_keyhole: "M50 26a13 13 0 0 1 7 24l5 23H38l5-23a13 13 0 0 1 7-24Z",
  seal_owl:
    "M33 28c5 4 10 5 17 5s12-1 17-5c1 8 3 12 3 22 0 14-8 25-20 25S30 64 30 50c0-10 2-14 3-22Zm9 11a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm16 0a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm-8 13-4 5 4 6 4-6-4-5Z",
  seal_laurel:
    "M48 74C34 72 26 62 27 47c4 1 6 3 7 6 0-5 1-9 4-13 3 3 4 6 3 10 2-3 4-5 7-6 0 5-2 9-6 11 3-1 5 0 7 1-2 4-5 5-9 4 2 5 5 8 10 10v4Zm4 0c14-2 22-12 21-27-4 1-6 3-7 6 0-5-1-9-4-13-3 3-4 6-3 10-2-3-4-5-7-6 0 5 2 9 6 11-3-1-5 0-7 1 2 4 5 5 9 4-2 5-5 8-10 10v4Zm-2-44 2 5 5 .4-4 3.4 1.3 5-4.3-2.8-4.3 2.8 1.3-5-4-3.4 5-.4 2-5Z",
  seal_palimpsest: "M30 30h27l-6 8H38v24l-8 8V30Zm40 40H43l6-8h13V38l8-8v40ZM45 45h10v10H45z",
};

export const WAX_BLOB =
  "M50 4C62 2 71 9 79 14c9 5 16 13 16 24 0 8 3 14 1 23-2 11-10 17-18 23-8 7-16 12-28 12-11 0-19-4-28-10C13 80 6 73 4 61 2 51 5 45 6 36 8 25 15 18 24 12 32 7 40 5 50 4Z";

/** Light, body and shadow of each seal's wax. */
export const WAX_COLORS: Record<string, [light: string, base: string, dark: string]> = {
  seal_raven: ["#c4483a", "#9b2620", "#5e110f"],
  seal_compass: ["#4f7fb0", "#2b557f", "#142e4a"],
  seal_keyhole: ["#e0ab4a", "#b57d22", "#6d450c"],
  seal_owl: ["#8d62a3", "#633d78", "#371d46"],
  seal_laurel: ["#5f9a68", "#386b43", "#1a3c23"],
  seal_palimpsest: ["#59504b", "#332c29", "#151110"],
};
