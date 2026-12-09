import { themeById, type ThemeId } from "../types";

export function buildCaption(text: string, author: string, tags: ThemeId[]): string {
  const hashes = tags.map((tag) => themeById(tag).hash);
  const unique = [...new Set(hashes)];
  const tagLine = [...unique, "#Forge", "#Motivation"].join(" ");
  const line = text.trim();
  const who = author.trim() || "Unknown";
  return `"${line}"\n— ${who}\n\n${tagLine}`;
}
