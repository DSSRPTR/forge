import raw from "../data/quotes.json";
import { isTheme, THEME_IDS, type Quote, type ThemeId } from "../types";

type RawQuote = {
  id?: unknown;
  text?: unknown;
  author?: unknown;
  topic?: unknown;
  tags?: unknown;
  sourceName?: unknown;
  sourceUrl?: unknown;
};

function asQuote(value: RawQuote): Quote | null {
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
  };
}

export const QUOTES: Quote[] = (raw as RawQuote[]).map(asQuote).filter((quote): quote is Quote => quote !== null);

export function countByTheme(quotes: Quote[]): Record<ThemeId, number> {
  const counts = Object.fromEntries(THEME_IDS.map((id) => [id, 0])) as Record<ThemeId, number>;
  for (const quote of quotes) {
    for (const tag of quote.tags) counts[tag] += 1;
  }
  return counts;
}
