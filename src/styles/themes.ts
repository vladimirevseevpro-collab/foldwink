export type DeskTheme = "walnut" | "matcha" | "midnight" | "manila";

export interface ThemeInfo {
  id: DeskTheme;
  labelEn: string;
  labelRu: string;
  labelDe: string;
  icon: string;
  paletteColor: string;
  bgColor: string;
  unlockSolvedCount: number;
}

export const THEMES: readonly ThemeInfo[] = [
  {
    id: "walnut",
    labelEn: "Evening Walnut",
    labelRu: "Вечерний орех",
    labelDe: "Abend-Walnuss",
    icon: "🌰",
    paletteColor: "#e27a5b",
    bgColor: "#1a1614",
    unlockSolvedCount: 0,
  },
  {
    id: "matcha",
    labelEn: "Matcha Studio",
    labelRu: "Чайная студия",
    labelDe: "Matcha-Studio",
    icon: "🍵",
    paletteColor: "#60b278",
    bgColor: "#121914",
    unlockSolvedCount: 3,
  },
  {
    id: "midnight",
    labelEn: "Midnight Kyoto",
    labelRu: "Ночной Киото",
    labelDe: "Mitternacht-Kyoto",
    icon: "🌌",
    paletteColor: "#a58ded",
    bgColor: "#10131c",
    unlockSolvedCount: 10,
  },
  {
    id: "manila",
    labelEn: "Manila Archive",
    labelRu: "Винтажный архив",
    labelDe: "Manila-Archiv",
    icon: "📜",
    paletteColor: "#df9f43",
    bgColor: "#1f1a14",
    unlockSolvedCount: 20,
  },
];

function syncThemeColorMeta(theme: DeskTheme): void {
  if (typeof document === "undefined" || typeof document.querySelector !== "function") return;
  const info = THEMES.find((t) => t.id === theme) ?? THEMES[0];
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", info.bgColor);
}

const THEME_STORAGE_KEY = "foldwink:theme";

export function loadTheme(): DeskTheme {
  if (typeof localStorage === "undefined") {
    return "walnut";
  }
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === "matcha" || raw === "midnight" || raw === "manila" || raw === "walnut") {
      return raw;
    }
    return "walnut";
  } catch {
    return "walnut";
  }
}

export function saveTheme(theme: DeskTheme): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
    if (typeof document !== "undefined" && document.documentElement) {
      document.documentElement.setAttribute("data-theme", theme);
      syncThemeColorMeta(theme);
    }
  } catch {
    /* storage unavailable */
  }
}

export function applyInitialTheme(): void {
  if (typeof document === "undefined") return;
  const theme = loadTheme();
  document.documentElement.setAttribute("data-theme", theme);
  syncThemeColorMeta(theme);
}
