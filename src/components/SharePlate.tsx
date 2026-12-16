"use client";

import { useEffect, useState, type CSSProperties } from "react";
import type { StyleId } from "../lib/presets";
import { PlateCanvas } from "./PlateCanvas";

type Graphic = {
  text: string;
  author: string;
  style: StyleId;
  width: number;
  height: number;
  watermark: boolean;
  backgroundUrl: string | null;
};

export function SharePlate({ id }: { id: string }) {
  const [graphic, setGraphic] = useState<Graphic | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    void fetch(`/api/graphics/${id}`)
      .then(async (response) => {
        if (!response.ok) throw new Error("missing");
        const body = (await response.json()) as { graphic: Graphic };
        setGraphic(body.graphic);
      })
      .catch(() => setError("That plate is not on the wall."));
  }, [id]);

  if (error) return <div className="empty plate"><h2>{error}</h2></div>;
  if (!graphic) return <p className="count-line">Drawing the plate…</p>;
  return (
    <div className="page">
      <section className="preview-wrap plate">
        <p className="eyebrow">Shared plate</p>
        <div className="preview-sizer" style={{ "--plate-ratio": String(graphic.width / graphic.height) } as CSSProperties}>
          <PlateCanvas
            text={graphic.text}
            author={graphic.author}
            style={graphic.style}
            width={graphic.width}
            height={graphic.height}
            watermark={graphic.watermark}
            backgroundSrc={graphic.backgroundUrl}
            testId="share-canvas"
          />
        </div>
        <p className="byline" data-testid="share-author">Original author: {graphic.author || "Unknown"}</p>
        <p className="preview-meta">{graphic.width} × {graphic.height}</p>
      </section>
    </div>
  );
}
