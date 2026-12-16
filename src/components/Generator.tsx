"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BACKGROUND_MOODS, LIBRARY, type BackgroundMood } from "../lib/backgrounds";
import { buildCaption } from "../lib/caption";
import { QUOTES } from "../lib/quotes";
import { SIZES, STYLES, isSize, isStyle, type SizeId, type StyleId } from "../lib/presets";
import { type ThemeId } from "../types";
import { PlateCanvas, type PlateHandle } from "./PlateCanvas";
import { useRef } from "react";

async function canvasBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), "image/png"));
}

export function Generator() {
  const params = useSearchParams();
  const router = useRouter();
  const id = params.get("id") ?? "";
  const plateRef = useRef<PlateHandle>(null);
  const quote = id ? QUOTES.find((item) => item.id === id) : undefined;
  const [text, setText] = useState(quote?.text ?? "");
  const [author, setAuthor] = useState(quote?.author ?? "");
  const [tags, setTags] = useState<ThemeId[]>(quote?.tags ?? ["grit", "determination"]);
  const [style, setStyle] = useState<StyleId>(isStyle(params.get("style")) ? (params.get("style") as StyleId) : "ember");
  const [sizeId, setSizeId] = useState<SizeId>(isSize(params.get("size")) ? (params.get("size") as SizeId) : "square");
  const [watermark, setWatermark] = useState(true);
  const [libraryMood, setLibraryMood] = useState<BackgroundMood | "All">("All");
  const [libraryId, setLibraryId] = useState<string | null>(null);
  const [uploadUrl, setUploadUrl] = useState<string | null>(null);
  const [generatedUrl, setGeneratedUrl] = useState<string | null>(null);
  const [subject, setSubject] = useState("");
  const [status, setStatus] = useState("");
  const [shareHref, setShareHref] = useState("");
  const [busy, setBusy] = useState(false);
  const size = SIZES.find((item) => item.id === sizeId) ?? SIZES[0];
  const backgroundSrc = generatedUrl || uploadUrl || LIBRARY.find((item) => item.id === libraryId)?.file || null;
  const backgroundKind = generatedUrl ? "generated" : uploadUrl ? "upload" : libraryId ? "library" : "none";

  const caption = useMemo(
    () => buildCaption(text || "Set a line to strike", author || "Unknown", tags),
    [author, tags, text],
  );
  const ready = text.trim().length > 0;

  const chooseQuote = (nextId: string) => {
    const next = nextId ? QUOTES.find((item) => item.id === nextId) : undefined;
    setText(next?.text ?? "");
    setAuthor(next?.author ?? "");
    setTags(next?.tags ?? ["grit", "determination"]);
    setShareHref("");
    router.replace(nextId ? `/forge?id=${encodeURIComponent(nextId)}` : "/forge");
  };

  const download = async () => {
    const canvas = plateRef.current?.canvas();
    if (!canvas || !ready) return;
    const blob = await canvasBlob(canvas);
    if (!blob) return setStatus("Could not encode the PNG.");
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `forge-${style}-${size.id}.png`;
    link.click();
    URL.revokeObjectURL(url);
    setStatus(`Downloaded ${size.width}×${size.height}. Author: ${author.trim() || "Unknown"}.`);
  };

  const copyImage = async () => {
    const canvas = plateRef.current?.canvas();
    if (!canvas || !ready) return;
    if (!navigator.clipboard || typeof ClipboardItem === "undefined") {
      setStatus("This browser can't copy images to the clipboard. Download the PNG instead.");
      return;
    }
    try {
      const blob = await canvasBlob(canvas);
      if (!blob) throw new Error("empty");
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      setStatus("Image copied.");
    } catch {
      setStatus("Couldn't copy the image. Download the PNG instead.");
    }
  };

  const copyCaption = async () => {
    if (!ready) return;
    try {
      await navigator.clipboard.writeText(caption);
      setStatus("Caption copied.");
    } catch {
      setStatus("Couldn't copy the caption.");
    }
  };

  const generate = async () => {
    setBusy(true);
    setStatus("Asking the furnace for a background…");
    const response = await fetch("/api/images", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ subject, mood: libraryMood === "All" ? "Fiery" : libraryMood }),
    });
    const body = (await response.json().catch(() => null)) as { dataUrl?: string; message?: string; error?: string } | null;
    setBusy(false);
    if (!response.ok || !body?.dataUrl) {
      setStatus(body?.message || "Custom generation is unavailable. Pick a library plate instead.");
      return;
    }
    setGeneratedUrl(body.dataUrl);
    setUploadUrl(null);
    setLibraryId(null);
    setStatus("Background is on the plate. The author line stays.");
  };

  const save = async (published: boolean) => {
    if (!ready) return;
    setBusy(true);
    const response = await fetch("/api/graphics", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        text,
        author: author.trim() || "Unknown",
        quoteId: quote?.id ?? null,
        style,
        width: size.width,
        height: size.height,
        watermark,
        backgroundKind,
        backgroundId: backgroundKind === "library" ? libraryId : null,
        backgroundDataUrl: backgroundKind === "upload" || backgroundKind === "generated" ? backgroundSrc : null,
        published,
      }),
    });
    const body = (await response.json().catch(() => null)) as { href?: string; error?: string } | null;
    setBusy(false);
    if (!response.ok || !body?.href) {
      setStatus(body?.error || "Could not save the plate.");
      return;
    }
    setShareHref(body.href);
    setStatus(published ? "Published to the gallery." : "Saved to your rack.");
  };

  const shownLibrary = LIBRARY.filter((item) => libraryMood === "All" || item.mood === libraryMood);

  return (
    <div className="page generator">
      <section className="controls plate plate-heavy">
        <p className="eyebrow">The press</p>
        <h1 className="display display-small">Forge a plate</h1>
        <label className="field">
          <span className="field-label">From the rack</span>
          <select data-testid="quote-select" value={id} onChange={(event) => chooseQuote(event.target.value)}>
            <option value="">Custom plate</option>
            {QUOTES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.author} — {item.text.slice(0, 72)}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field-label">Line</span>
          <textarea data-testid="quote-text" value={text} onChange={(event) => setText(event.target.value)} rows={5} />
        </label>
        <label className="field">
          <span className="field-label">Author</span>
          <input data-testid="quote-author" value={author} onChange={(event) => setAuthor(event.target.value)} placeholder="Unknown" />
        </label>
        <fieldset className="field">
          <legend className="field-label">Style</legend>
          <div className="swatches">
            {STYLES.map((item) => (
              <button key={item.id} type="button" className={style === item.id ? "swatch is-on" : "swatch"} data-testid={`style-${item.id}`} aria-pressed={style === item.id} onClick={() => setStyle(item.id)}>
                <span className={`swatch-chip swatch-${item.id}`} aria-hidden="true" />
                <span><strong>{item.label}</strong><small>{item.detail}</small></span>
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="field">
          <legend className="field-label">Plate size</legend>
          <div className="sizes">
            {SIZES.map((item) => (
              <button key={item.id} type="button" className={sizeId === item.id ? "chip is-on" : "chip"} data-testid={`size-${item.id}`} aria-pressed={sizeId === item.id} onClick={() => setSizeId(item.id)}>
                {item.label}
                <span className="size-dim">{item.width}×{item.height}</span>
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="field">
          <legend className="field-label">Background library</legend>
          <div className="chips">
            <button type="button" className="chip" aria-pressed={libraryMood === "All"} onClick={() => setLibraryMood("All")}>All</button>
            {BACKGROUND_MOODS.map((mood) => (
              <button key={mood} type="button" className="chip" data-testid={`bg-mood-${mood}`} aria-pressed={libraryMood === mood} onClick={() => setLibraryMood(mood)}>{mood}</button>
            ))}
          </div>
          <div className="library-grid">
            {shownLibrary.map((item) => (
              <button key={item.id} type="button" className={libraryId === item.id && !uploadUrl && !generatedUrl ? "thumb is-on" : "thumb"} data-testid={`bg-${item.id}`} title={`${item.title} · ${item.mood}`} onClick={() => { setLibraryId(item.id); setUploadUrl(null); setGeneratedUrl(null); }}>
                <img src={item.file} alt="" />
                <span>{item.mood}</span>
              </button>
            ))}
          </div>
          <label className="field">
            <span className="field-label">Upload your own image</span>
            <input data-testid="upload-bg" type="file" accept="image/jpeg,image/png" onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              const reader = new FileReader();
              reader.onload = () => {
                setUploadUrl(typeof reader.result === "string" ? reader.result : null);
                setLibraryId(null);
                setGeneratedUrl(null);
              };
              reader.readAsDataURL(file);
            }} />
          </label>
          <label className="field">
            <span className="field-label">Generate a background</span>
            <input data-testid="gen-subject" value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="Optional subject, such as anvil at dusk" />
          </label>
          <button type="button" className="btn btn-steel" data-testid="generate-bg" onClick={() => void generate()} disabled={busy}>Generate in the app</button>
        </fieldset>
        <label className="check">
          <input type="checkbox" checked={watermark} onChange={(event) => setWatermark(event.target.checked)} />
          <span>FORGE watermark</span>
        </label>
        <div className="action-row">
          <button type="button" className="btn btn-ember" data-testid="download" onClick={() => void download()} disabled={!ready}>Download PNG</button>
          <button type="button" className="btn btn-steel" data-testid="copy-image" onClick={() => void copyImage()} disabled={!ready}>Copy image</button>
          <button type="button" className="btn btn-steel" data-testid="copy-caption" onClick={() => void copyCaption()} disabled={!ready}>Copy caption</button>
          <button type="button" className="btn btn-steel" data-testid="save-plate" onClick={() => void save(false)} disabled={!ready || busy}>Save</button>
          <button type="button" className="btn btn-ember" data-testid="publish-plate" onClick={() => void save(true)} disabled={!ready || busy}>Publish</button>
        </div>
        <p className="status" role="status" data-testid="status">{status}</p>
        {shareHref ? <a className="text-link" data-testid="share-link" href={shareHref}>{shareHref}</a> : null}
        <pre className="caption-preview" data-testid="caption-preview">{caption}</pre>
      </section>
      <section className="preview-wrap plate">
        <div className="preview-frame">
          <div className="preview-sizer" style={{ "--plate-ratio": String(size.width / size.height) } as CSSProperties}>
            <PlateCanvas ref={plateRef} text={text} author={author} style={style} width={size.width} height={size.height} watermark={watermark} backgroundSrc={backgroundSrc} testId="generator-canvas" />
          </div>
        </div>
        <p className="preview-meta" data-testid="plate-meta">
          Export plate · {size.width} × {size.height} · author {author.trim() || "Unknown"}
          {plateRef.current?.fontSize ? ` · type fitted at ${plateRef.current.fontSize}px` : ""}
        </p>
      </section>
    </div>
  );
}
