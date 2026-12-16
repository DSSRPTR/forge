"use client";

import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import type { StyleId } from "../lib/presets";
import { QUOTES } from "../lib/quotes";
import { useFavorites } from "../lib/useFavorites";
import { PlateCanvas } from "./PlateCanvas";

type Graphic = {
  id: string;
  ownerName: string;
  text: string;
  author: string;
  style: StyleId;
  width: number;
  height: number;
  watermark: boolean;
  backgroundUrl: string | null;
  published: boolean;
  pinned: boolean;
  mine: boolean;
};

export function Gallery({ scope }: { scope: "gallery" | "mine" }) {
  const [graphics, setGraphics] = useState<Graphic[]>([]);
  const [error, setError] = useState("");
  const favorites = useFavorites();
  const savedQuotes = scope === "mine" ? QUOTES.filter((quote) => favorites.ids.includes(quote.id)) : [];

  const load = async () => {
    const response = await fetch(`/api/graphics?scope=${scope}`);
    if (!response.ok) {
      setError("The rack could not be loaded.");
      return;
    }
    const body = (await response.json()) as { graphics?: Graphic[] };
    setGraphics(body.graphics ?? []);
    setError("");
  };

  useEffect(() => {
    void load().catch(() => setError("The rack could not be loaded."));
    // load closes over scope, which is the only input.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope]);

  const pin = async (graphic: Graphic) => {
    await fetch("/api/pins", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ graphicId: graphic.id, pinned: !graphic.pinned }),
    });
    await load();
  };

  return (
    <div className="page">
      <section className="hero plate plate-heavy">
        <p className="eyebrow">{scope === "gallery" ? "Public wall" : "Your rack"}</p>
        <h1 className="display display-small">{scope === "gallery" ? "Plates other hands struck" : "Favorites and plates"}</h1>
        <p className="deck">
          {scope === "gallery"
            ? "Published plates stay on the server. Pin one and it joins the quotes you saved."
            : "Saved quotes and the plates you forged or pinned sit in this one collection. Every plate names its author."}
        </p>
        {error || favorites.error ? <p className="status">{error || favorites.error}</p> : null}
      </section>
      {scope === "mine" ? (
        <section>
          <p className="count-line">Saved quotes</p>
          {savedQuotes.length === 0 ? <div className="empty plate"><h2>No quotes saved yet.</h2><p>Use Save on a card in the collection.</p></div> : (
            <div className="grid">
              {savedQuotes.map((quote) => (
                <article key={quote.id} className="card plate" data-testid="saved-quote">
                  <p className="quote-text">{quote.text}</p>
                  <p className="byline">{quote.author}</p>
                  <div className="card-actions">
                    <Link className="btn btn-ember btn-small" href={`/forge?id=${encodeURIComponent(quote.id)}`}>Forge it</Link>
                    <button type="button" className="btn btn-steel btn-small" onClick={() => void favorites.toggle(quote.id)}>Remove</button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      ) : null}
      <p className="count-line">{scope === "mine" ? "Plates" : "Gallery"}</p>
      {graphics.length === 0 ? <div className="empty plate"><h2>The wall is bare.</h2><p>Forge a plate and publish it, or pin one from the gallery.</p></div> : null}
      <div className="grid">
        {graphics.map((graphic) => (
          <article key={graphic.id} className="card plate" data-testid="gallery-card">
            <div className="preview-sizer" style={{ "--plate-ratio": String(graphic.width / graphic.height) } as CSSProperties}>
              <PlateCanvas
                text={graphic.text}
                author={graphic.author}
                style={graphic.style}
                width={Math.round(graphic.width / 3)}
                height={Math.round(graphic.height / 3)}
                watermark={graphic.watermark}
                backgroundSrc={graphic.backgroundUrl}
              />
            </div>
            <p className="byline">{graphic.author || "Unknown"}</p>
            <p className="serial">{graphic.ownerName}</p>
            <div className="card-actions">
              <a className="btn btn-ember btn-small" href={`/share/${graphic.id}`}>Open</a>
              <button type="button" className="btn btn-steel btn-small" onClick={() => void pin(graphic)}>{graphic.pinned ? "Unpin" : "Pin"}</button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
