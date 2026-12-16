"use client";

import { useEffect, useState, type CSSProperties } from "react";
import type { StyleId } from "../lib/presets";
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
            : "Saved quotes stay on the quote rack. Plates you forged or pinned are listed here, each with its author."}
        </p>
        {error ? <p className="status">{error}</p> : null}
      </section>
      {graphics.length === 0 ? <div className="empty plate"><h2>The wall is bare.</h2><p>Forge a plate and publish it.</p></div> : null}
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
