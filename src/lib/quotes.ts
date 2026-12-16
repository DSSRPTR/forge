import raw from "../data/quotes.json";
import { MOOD_IDS, moodsFor, type MoodId } from "./moods";
import { isTheme, THEME_IDS, type Quote, type ThemeId } from "../types";

export type ForgeQuote = Quote & { moods: MoodId[] };

type RawQuote = {
  id?: unknown;
  text?: unknown;
  author?: unknown;
  topic?: unknown;
  tags?: unknown;
  sourceName?: unknown;
  sourceUrl?: unknown;
};

function asQuote(value: RawQuote): ForgeQuote | null {
  if (typeof value.id !== "string" || typeof value.text !== "string" || !value.text.trim()) return null;
  if (typeof value.author !== "string" || !value.author.trim()) return null;
  if (typeof value.topic !== "string" || !isTheme(value.topic)) return null;
  if (typeof value.sourceName !== "string" || !value.sourceName.trim()) return null;
  if (!Array.isArray(value.tags)) return null;
  const tags = value.tags.filter((tag): tag is ThemeId => typeof tag === "string" && isTheme(tag));
  if (!tags.length || !tags.includes(value.topic)) return null;
  const sourceUrl = typeof value.sourceUrl === "string" && value.sourceUrl.startsWith("http") ? value.sourceUrl : undefined;
  return {
    id: value.id,
    text: value.text.trim(),
    author: value.author.trim(),
    topic: value.topic,
    tags,
    sourceName: value.sourceName.trim(),
    sourceUrl,
    moods: moodsFor(value.text.trim(), value.topic),
  };
}

export const QUOTES: ForgeQuote[] = (raw as RawQuote[]).map(asQuote).filter((quote): quote is ForgeQuote => quote !== null);

export function countByTheme(quotes: ForgeQuote[]): Record<ThemeId, number> {
  const counts = Object.fromEntries(THEME_IDS.map((id) => [id, 0])) as Record<ThemeId, number>;
  for (const quote of quotes) {
    for (const tag of quote.tags) counts[tag] += 1;
  }
  return counts;
}

export function countByMood(quotes: ForgeQuote[]): Record<MoodId, number> {
  const counts = Object.fromEntries(MOOD_IDS.map((id) => [id, 0])) as Record<MoodId, number>;
  for (const quote of quotes) {
    for (const mood of quote.moods) counts[mood] += 1;
  }
  return counts;
}
