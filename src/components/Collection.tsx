"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { MOODS, type MoodId } from "../lib/moods";
import { QUOTES, countByMood, countByTheme, type ForgeQuote } from "../lib/quotes";
import { useFavorites } from "../lib/useFavorites";
import { THEMES, type ThemeId } from "../types";
import { QuoteCard } from "./QuoteCard";

type SortId = "featured" | "author" | "author-desc" | "shortest" | "longest";

const THEME_COUNTS = countByTheme(QUOTES);
const MOOD_COUNTS = countByMood(QUOTES);

export function Collection() {
  const { ids, toggle, has, error } = useFavorites();
  const [search, setSearch] = useState("");
  const [themes, setThemes] = useState<ThemeId[]>([]);
  const [moods, setMoods] = useState<MoodId[]>([]);
  const [onlySaved, setOnlySaved] = useState(false);
  const [sort, setSort] = useState<SortId>("featured");
  const [struck, setStruck] = useState<ForgeQuote | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [setMood, setSetMood] = useState<MoodId>("grit");

  const saved = useMemo(() => new Set(ids), [ids]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const list = QUOTES.filter((quote) => {
      if (onlySaved && !saved.has(quote.id)) return false;
      if (themes.length && !quote.tags.some((tag) => themes.includes(tag))) return false;
      if (moods.length && !quote.moods.some((mood) => moods.includes(mood))) return false;
      if (!needle) return true;
      const moodText = quote.moods.join(" ");
      return `${quote.text} ${quote.author} ${moodText}`.toLowerCase().includes(needle);
    });
    const copy = [...list];
    if (sort === "author") copy.sort((a, b) => a.author.localeCompare(b.author) || a.text.localeCompare(b.text));
    if (sort === "author-desc") copy.sort((a, b) => b.author.localeCompare(a.author) || a.text.localeCompare(b.text));
    if (sort === "shortest") copy.sort((a, b) => a.text.length - b.text.length || a.author.localeCompare(b.author));
    if (sort === "longest") copy.sort((a, b) => b.text.length - a.text.length || a.author.localeCompare(b.author));
    return copy;
  }, [moods, onlySaved, saved, search, sort, themes]);

  useEffect(() => {
    if (!struck) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setStruck(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [struck]);

  const togglePick = (id: string) => {
    setPicked((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 5) return prev;
      return [...prev, id];
    });
  };

  const strike = () => {
    if (!filtered.length) return;
    const pick = filtered[Math.floor(Math.random() * filtered.length)];
    if (pick) setStruck(pick);
  };

  const themedIds = useMemo(() => {
    const pool = QUOTES.filter((quote) => quote.moods.includes(setMood));
    if (pool.length <= 5) return pool.map((quote) => quote.id);
    const pickedIds: string[] = [];
    for (let index = 0; index < 5; index += 1) {
      const quote = pool[Math.round((index * (pool.length - 1)) / 4)];
      if (quote && !pickedIds.includes(quote.id)) pickedIds.push(quote.id);
    }
    return pickedIds;
  }, [setMood]);

  return (
    <div className="page">
      <section className="hero plate plate-heavy">
        <p className="eyebrow">Heat. Hammer. Hold.</p>
        <h1 className="display">Words, struck hot.</h1>
        <p className="deck">
          Filter by theme or mood, search the rack, then strike one line or a set of five. Saved quotes and forged
          plates live in your rack on the server.
        </p>
        <div className="hero-row">
          <label className="search">
            <span className="field-label">Search quotes or authors</span>
            <input
              data-testid="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="perseverance, Churchill, hope…"
              type="search"
            />
          </label>
          <button type="button" className="btn btn-ember" data-testid="strike" onClick={strike}>
            Strike a quote
          </button>
        </div>
      </section>

      <div className="toolbar">
        <div className="chips" role="group" aria-label="Filter by theme">
          <button type="button" className="chip" aria-pressed={themes.length === 0} onClick={() => setThemes([])}>
            All {QUOTES.length}
          </button>
          {THEMES.map((theme) => (
            <button
              key={theme.id}
              type="button"
              className="chip"
              data-testid={`theme-${theme.id}`}
              aria-pressed={themes.includes(theme.id)}
              onClick={() => setThemes((prev) => (prev.includes(theme.id) ? prev.filter((item) => item !== theme.id) : [...prev, theme.id]))}
            >
              {theme.label} {THEME_COUNTS[theme.id]}
            </button>
          ))}
          <button type="button" className="chip" data-testid="saved-filter" aria-pressed={onlySaved} onClick={() => setOnlySaved((value) => !value)}>
            Saved {ids.length}
          </button>
        </div>
        <label className="sort">
          <span className="field-label">Sort</span>
          <select data-testid="sort" value={sort} onChange={(event) => setSort(event.target.value as SortId)}>
            <option value="featured">Featured</option>
            <option value="author">Author A–Z</option>
            <option value="author-desc">Author Z–A</option>
            <option value="shortest">Shortest</option>
            <option value="longest">Longest</option>
          </select>
        </label>
      </div>

      <div className="chips" role="group" aria-label="Filter by mood">
        {MOODS.map((mood) => (
          <button
            key={mood.id}
            type="button"
            className="chip"
            data-testid={`mood-${mood.id}`}
            aria-pressed={moods.includes(mood.id)}
            onClick={() => setMoods((prev) => (prev.includes(mood.id) ? prev.filter((item) => item !== mood.id) : [...prev, mood.id]))}
          >
            {mood.label} {MOOD_COUNTS[mood.id]}
          </button>
        ))}
      </div>

      <div className="batch-bar plate">
        <p>
          {picked.length} of 5 selected
          {error ? ` · ${error}` : ""}
        </p>
        <Link className="btn btn-ember btn-small" href={picked.length ? `/batch?ids=${picked.join(",")}` : "/batch"} data-testid="forge-selected">
          Forge selected
        </Link>
        <label className="sort">
          <span className="field-label">Themed set</span>
          <select data-testid="set-mood" value={setMood} onChange={(event) => setSetMood(event.target.value as MoodId)}>
            {MOODS.map((mood) => (
              <option key={mood.id} value={mood.id}>
                {mood.label}
              </option>
            ))}
          </select>
        </label>
        <Link className="btn btn-steel btn-small" href={`/batch?ids=${themedIds.join(",")}&mood=${setMood}`} data-testid="forge-themed">
          Forge a {setMood} set
        </Link>
      </div>

      <p className="count-line" data-testid="result-count">
        {filtered.length} {filtered.length === 1 ? "plate" : "plates"} on the rack
      </p>

      {filtered.length === 0 ? (
        <div className="empty plate">
          <h2>The fire is quiet.</h2>
          <p>Nothing on the rack matches that search. Clear a filter or strike a wider set.</p>
        </div>
      ) : (
        <div className="grid">
          {filtered.map((quote) => (
            <QuoteCard
              key={quote.id}
              quote={quote}
              saved={has(quote.id)}
              onToggleSave={(id) => void toggle(id)}
              selected={picked.includes(quote.id)}
              selectDisabled={picked.length >= 5}
              onToggleSelect={togglePick}
            />
          ))}
        </div>
      )}

      {struck ? (
        <div className="modal-back" onClick={() => setStruck(null)}>
          <div className="modal plate plate-heavy" role="dialog" aria-modal="true" aria-labelledby="strike-title" onClick={(event) => event.stopPropagation()}>
            <p className="eyebrow" id="strike-title">Struck from the rack</p>
            <p className="modal-quote">{struck.text}</p>
            <p className="byline">{struck.author}</p>
            <p className="tag-row">
              {struck.moods.map((mood) => (
                <span key={mood}>{mood}</span>
              ))}
            </p>
            <div className="modal-actions">
              <Link className="btn btn-ember" href={`/forge?id=${encodeURIComponent(struck.id)}`}>Forge it</Link>
              <button type="button" className="btn btn-steel" onClick={() => void toggle(struck.id)}>
                {has(struck.id) ? "Saved" : "Save"}
              </button>
              <button type="button" className="btn btn-steel" onClick={strike}>Strike again</button>
              <button type="button" className="btn btn-ghost" onClick={() => setStruck(null)}>Close</button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
