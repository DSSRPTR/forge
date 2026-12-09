export const THEME_IDS = [
  "growth-mindset",
  "resilience",
  "grit",
  "determination",
  "positive-mindset",
] as const;

export type ThemeId = (typeof THEME_IDS)[number];

export type Quote = {
  id: string;
  text: string;
  author: string;
  topic: ThemeId;
  tags: ThemeId[];
  sourceName: string;
  sourceUrl?: string;
};

export const THEMES: { id: ThemeId; label: string; stamp: string; hash: string }[] = [
  { id: "growth-mindset", label: "Growth mindset", stamp: "GROW", hash: "#GrowthMindset" },
  { id: "resilience", label: "Resilience", stamp: "ENDURE", hash: "#Resilience" },
  { id: "grit", label: "Grit", stamp: "GRIT", hash: "#Grit" },
  { id: "determination", label: "Determination", stamp: "DRIVE", hash: "#Determination" },
  { id: "positive-mindset", label: "Positive mindset", stamp: "LIFT", hash: "#PositiveMindset" },
];

export function isTheme(value: string): value is ThemeId {
  return (THEME_IDS as readonly string[]).includes(value);
}

export function themeById(id: ThemeId) {
  return THEMES.find((theme) => theme.id === id) ?? THEMES[0];
}
