import { Link } from "react-router-dom";
import { themeById, type Quote } from "../types";

type QuoteCardProps = {
  quote: Quote;
  saved: boolean;
  onToggleSave: (id: string) => void;
};

export function QuoteCard({ quote, saved, onToggleSave }: QuoteCardProps) {
  return (
    <article className="card plate" data-testid="quote-card">
      <div className="card-top">
        <span className="stamp">{themeById(quote.topic).stamp}</span>
        <span className="serial">{quote.id.slice(-4).toUpperCase()}</span>
      </div>
      <p className="quote-text">{quote.text}</p>
      <p className="byline">{quote.author}</p>
      <ul className="tag-row">
        {quote.tags.map((tag) => (
          <li key={tag}>{themeById(tag).label}</li>
        ))}
      </ul>
      <div className="card-actions">
        <Link className="btn btn-ember btn-small" to={`/forge?id=${encodeURIComponent(quote.id)}`}>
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
