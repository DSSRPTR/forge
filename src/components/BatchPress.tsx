"use client";

import { zipSync } from "fflate";
import { useMemo, useRef, useState, type CSSProperties } from "react";
import { useSearchParams } from "next/navigation";
import { QUOTES } from "../lib/quotes";
import { SIZES, STYLES, isSize, isStyle, type SizeId, type StyleId } from "../lib/presets";
import { LIBRARY } from "../lib/backgrounds";
import { PlateCanvas, type PlateHandle } from "./PlateCanvas";

export function BatchPress() {
  const params = useSearchParams();
  const ids = (params.get("ids") ?? "").split(",").map((item) => item.trim()).filter(Boolean).slice(0, 5);
  const mood = params.get("mood");
  const quotes = useMemo(() => ids.map((id) => QUOTES.find((quote) => quote.id === id)).filter((quote) => quote != null), [ids]);
  const [style, setStyle] = useState<StyleId>(isStyle(params.get("style")) ? (params.get("style") as StyleId) : "ember");
  const [sizeId, setSizeId] = useState<SizeId>(isSize(params.get("size")) ? (params.get("size") as SizeId) : "story");
  const [libraryId, setLibraryId] = useState<string>("forge-sparks");
  const [status, setStatus] = useState("");
  const [links, setLinks] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const refs = useRef<(PlateHandle | null)[]>([]);
  const size = SIZES.find((item) => item.id === sizeId) ?? SIZES[2];
  const backgroundSrc = LIBRARY.find((item) => item.id === libraryId)?.file ?? null;

  const saveAll = async (published: boolean) => {
    setBusy(true);
    const hrefs: string[] = [];
    for (const quote of quotes) {
      const response = await fetch("/api/graphics", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          text: quote.text,
          author: quote.author || "Unknown",
          quoteId: quote.id,
          style,
          width: size.width,
          height: size.height,
          watermark: true,
          backgroundKind: "library",
          backgroundId: libraryId,
          published,
        }),
      });
      const body = (await response.json().catch(() => null)) as { href?: string; error?: string } | null;
      if (!response.ok || !body?.href) {
        setStatus(body?.error || "One plate did not save.");
        setBusy(false);
        return;
      }
      hrefs.push(body.href);
    }
    setLinks(hrefs);
    setBusy(false);
    setStatus(published ? "Published the set. Each plate keeps its author." : "Saved the set to your rack.");
  };

  const downloadZip = async () => {
    const files: Record<string, Uint8Array> = {};
    for (const [index, quote] of quotes.entries()) {
      const canvas = refs.current[index]?.canvas();
      if (!canvas) continue;
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob((item) => resolve(item), "image/png"));
      if (!blob) continue;
      const slug = quote.author.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "unknown";
      files[`${index + 1}-${slug}.png`] = new Uint8Array(await blob.arrayBuffer());
    }
    const zipped = zipSync(files);
    const url = URL.createObjectURL(new Blob([zipped], { type: "application/zip" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "forge-batch.zip";
    link.click();
    URL.revokeObjectURL(url);
    setStatus(`Downloaded ${Object.keys(files).length} plates. Each file credits its author.`);
  };

  return (
    <div className="page">
      <section className="hero plate plate-heavy">
        <p className="eyebrow">{mood ? `${mood} set` : "Batch press"}</p>
        <h1 className="display display-small">Five at the anvil</h1>
        <p className="deck">Up to five lines, one pass. Story size is 1080×1920. Every plate names its author.</p>
        <div className="chips">
          {STYLES.map((item) => (
            <button key={item.id} type="button" className={style === item.id ? "chip is-on" : "chip"} onClick={() => setStyle(item.id)}>{item.label}</button>
          ))}
        </div>
        <div className="sizes">
          {SIZES.map((item) => (
            <button key={item.id} type="button" className={sizeId === item.id ? "chip is-on" : "chip"} data-testid={`batch-size-${item.id}`} onClick={() => setSizeId(item.id)}>
              {item.label} {item.width}×{item.height}
            </button>
          ))}
        </div>
        <label className="field">
          <span className="field-label">Shared background</span>
          <select data-testid="batch-bg" value={libraryId} onChange={(event) => setLibraryId(event.target.value)}>
            {LIBRARY.map((item) => (
              <option key={item.id} value={item.id}>{item.mood} — {item.title}</option>
            ))}
          </select>
        </label>
        <div className="action-row">
          <button type="button" className="btn btn-ember" data-testid="batch-zip" onClick={() => void downloadZip()} disabled={!quotes.length}>Download all</button>
          <button type="button" className="btn btn-steel" data-testid="batch-save" onClick={() => void saveAll(false)} disabled={!quotes.length || busy}>Save set</button>
          <button type="button" className="btn btn-ember" data-testid="batch-publish" onClick={() => void saveAll(true)} disabled={!quotes.length || busy}>Publish set</button>
        </div>
        <p className="status" data-testid="batch-status">{status}</p>
        {links.length ? (
          <ul className="link-list">
            {links.map((href) => (
              <li key={href}><a data-testid="batch-share" href={href}>{href}</a></li>
            ))}
          </ul>
        ) : null}
      </section>
      {quotes.length === 0 ? <div className="empty plate"><h2>No lines in the set.</h2><p>Pick up to five on the collection rack.</p></div> : null}
      <div className="batch-grid" data-testid="batch-grid">
        {quotes.map((quote, index) => (
          <article key={quote.id} className="plate batch-card">
            <div className="preview-sizer" style={{ "--plate-ratio": String(size.width / size.height) } as CSSProperties}>
              <PlateCanvas
                ref={(handle) => { refs.current[index] = handle; }}
                text={quote.text}
                author={quote.author}
                style={style}
                width={size.width}
                height={size.height}
                watermark
                backgroundSrc={backgroundSrc}
                testId={`batch-plate-${index}`}
              />
            </div>
            <p className="byline" data-testid={`batch-author-${index}`}>{quote.author || "Unknown"}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
