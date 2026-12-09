import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { countByTheme, QUOTES } from "../lib/quotes";
import { useFavorites } from "../lib/useFavorites";
import { THEMES, themeById, type Quote, type ThemeId } from "../types";
import { QuoteCard } from "./QuoteCard";

type SortId = "featured" | "author" | "author-desc" | "shortest" | "longest";

const COUNTS = countByTheme(QUOTES);

export function Collection() {
  const { ids, toggle, has } = useFavorites();
  const [search, setSearch] = useState("");
  const [themes, setThemes] = useState<ThemeId[]>([]);
  const [onlySaved, setOnlySaved] = useState(false);
  const [sort, setSort] = useState<SortId>("featured");
  const [struck, setStruck] = useState<Quote | null>(null);

  const saved = useMemo(() => new Set(ids), [ids]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const list = QUOTES.filter((quote) => {
      if (onlySaved && !saved.has(quote.id)) return false;
      if (themes.length && !quote.tags.some((tag) => themes.includes(tag))) return false;
      if (!needle) return true;
      return `${quote.text} ${quote.author}`.toLowerCase().includes(needle);
    });
    const copy = [...list];
    if (sort === "author") copy.sort((a, b) => a.author.localeCompare(b.author) || a.text.localeCompare(b.text));
    if (sort === "author-desc") copy.sort((a, b) => b.author.localeCompare(a.author) || a.text.localeCompare(b.text));
    if (sort === "shortest") copy.sort((a, b) => a.text.length - b.text.length || a.author.localeCompare(b.author));
    if (sort === "longest") copy.sort((a, b) => b.text.length - a.text.length || a.author.localeCompare(b.author));
    return copy;
  }, [onlySaved, saved, search, sort, themes]);

  useEffect(() => {
    if (!struck) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setStruck(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [struck]);

  const toggleTheme = (id: ThemeId) => {
    setThemes((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const strike = () => {
    if (!filtered.length) return;
    const pick = filtered[Math.floor(Math.random() * filtered.length)];
    if (pick) setStruck(pick);
  };

  return (
    <div className="page">
      <section className="hero plate plate-heavy">
        <p className="eyebrow">Heat. Hammer. Hold.</p>
        <h1 className="display">Words, struck hot.</h1>
        <p className="deck">
          A rack of lines on growth, resilience, grit, determination, and a positive mind. Filter the
          steel, save what you need, then forge one into a plate you can share.
        </p>
        <div className="hero-row">
          <label className="search">
            <span className="field-label">Search quotes or authors</span>
            <input
              data-testid="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="perseverance, Churchill, practice…"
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
          <button
            type="button"
            className="chip"
            aria-pressed={themes.length === 0}
            onClick={() => setThemes([])}
          >
            All {QUOTES.length}
          </button>
          {THEMES.map((theme) => (
            <button
              key={theme.id}
              type="button"
              className="chip"
              data-testid={`theme-${theme.id}`}
              aria-pressed={themes.includes(theme.id)}
              onClick={() => toggleTheme(theme.id)}
            >
              {theme.label} {COUNTS[theme.id]}
            </button>
          ))}
          <button
            type="button"
            className="chip"
            data-testid="saved-filter"
            aria-pressed={onlySaved}
            onClick={() => setOnlySaved((value) => !value)}
          >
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
            <QuoteCard key={quote.id} quote={quote} saved={has(quote.id)} onToggleSave={toggle} />
          ))}
        </div>
      )}

      {struck ? (
        <div className="modal-back" onClick={() => setStruck(null)}>
          <div
            className="modal plate plate-heavy"
            role="dialog"
            aria-modal="true"
            aria-labelledby="strike-title"
            onClick={(event) => event.stopPropagation()}
          >
            <p className="eyebrow" id="strike-title">
              Struck from the rack
            </p>
            <p className="modal-quote">{struck.text}</p>
            <p className="byline">{struck.author}</p>
            <p className="tag-row">
              {struck.tags.map((tag) => (
                <span key={tag}>{themeById(tag).label}</span>
              ))}
            </p>
            <div className="modal-actions">
              <Link className="btn btn-ember" to={`/forge?id=${encodeURIComponent(struck.id)}`}>
                Forge it
              </Link>
              <button type="button" className="btn btn-steel" onClick={() => toggle(struck.id)}>
                {has(struck.id) ? "Saved" : "Save"}
              </button>
              <button type="button" className="btn btn-steel" onClick={strike}>
                Strike again
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setStruck(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
