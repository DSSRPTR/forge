"use client";

import Link from "next/link";
import { MOODS } from "../lib/moods";
import type { ForgeQuote } from "../lib/quotes";
import { themeById } from "../types";

type QuoteCardProps = {
  quote: ForgeQuote;
  saved: boolean;
  onToggleSave: (id: string) => void;
  selected?: boolean;
  onToggleSelect?: (id: string) => void;
  selectDisabled?: boolean;
};

export function QuoteCard({ quote, saved, onToggleSave, selected, onToggleSelect, selectDisabled }: QuoteCardProps) {
  return (
    <article className="card plate" data-testid="quote-card">
      <div className="card-top">
        <span className="stamp">{themeById(quote.topic).stamp}</span>
        {onToggleSelect ? (
          <label className="check pick">
            <input
              type="checkbox"
              data-testid={`pick-${quote.id}`}
              checked={Boolean(selected)}
              disabled={selectDisabled && !selected}
              onChange={() => onToggleSelect(quote.id)}
            />
            <span>Batch</span>
          </label>
        ) : (
          <span className="serial">{quote.id.slice(-4).toUpperCase()}</span>
        )}
      </div>
      <p className="quote-text">{quote.text}</p>
      <p className="byline">{quote.author}</p>
      <ul className="tag-row">
        {quote.moods.map((mood) => (
          <li key={mood}>{MOODS.find((item) => item.id === mood)?.label ?? mood}</li>
        ))}
      </ul>
      <div className="card-actions">
        <Link className="btn btn-ember btn-small" href={`/forge?id=${encodeURIComponent(quote.id)}`}>
          Forge it
        </Link>
        <button
          type="button"
          className={saved ? "btn btn-steel btn-small is-saved" : "btn btn-steel btn-small"}
          aria-pressed={saved}
          onClick={() => onToggleSave(quote.id)}
        >
          {saved ? "Saved" : "Save"}
        </button>
        {quote.sourceUrl ? (
          <a className="text-link" href={quote.sourceUrl} target="_blank" rel="noreferrer">
            {quote.sourceName}
          </a>
        ) : (
          <span className="text-link is-quiet">{quote.sourceName}</span>
        )}
      </div>
    </article>
  );
}
