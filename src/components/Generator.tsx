import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useSearchParams } from "react-router-dom";
import { buildCaption } from "../lib/caption";
import { QUOTES } from "../lib/quotes";
import { SIZES, STYLES, isSize, isStyle, type SizeId, type StyleId } from "../lib/presets";
import { ensureForgeFonts, renderQuote } from "../lib/renderQuote";
import { THEMES, type ThemeId } from "../types";

async function canvasBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), "image/png"));
}

export function Generator() {
  const [params, setParams] = useSearchParams();
  const id = params.get("id") ?? "";
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [text, setText] = useState("");
  const [author, setAuthor] = useState("");
  const [tags, setTags] = useState<ThemeId[]>(["grit", "determination"]);
  const [style, setStyle] = useState<StyleId>(isStyle(params.get("style")) ? (params.get("style") as StyleId) : "ember");
  const [sizeId, setSizeId] = useState<SizeId>(isSize(params.get("size")) ? (params.get("size") as SizeId) : "square");
  const [watermark, setWatermark] = useState(true);
  const [fontSize, setFontSize] = useState(0);
  const [status, setStatus] = useState("");

  const size = SIZES.find((item) => item.id === sizeId) ?? SIZES[0];

  useEffect(() => {
    const quote = id ? QUOTES.find((item) => item.id === id) : undefined;
    if (quote) {
      setText(quote.text);
      setAuthor(quote.author);
      setTags(quote.tags);
      return;
    }
    setText("");
    setAuthor("");
    setTags(["grit", "determination"]);
  }, [id]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancel = false;
    ensureForgeFonts()
      .then(() => {
        if (cancel || !canvasRef.current) return;
        const result = renderQuote(canvasRef.current, {
          text,
          author,
          style,
          width: size.width,
          height: size.height,
          watermark,
        });
        setFontSize(result.fontSize);
      })
      .catch(() => {
        if (!cancel) setStatus("The plate could not be drawn.");
      });
    return () => {
      cancel = true;
    };
  }, [author, size.height, size.width, style, text, watermark]);

  const caption = useMemo(() => buildCaption(text || "Set a line to strike", author || "Unknown", tags), [author, tags, text]);
  const ready = text.trim().length > 0;

  const chooseQuote = (nextId: string) => {
    if (nextId) setParams({ id: nextId });
    else setParams({});
  };

  const download = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !ready) return;
    const blob = await canvasBlob(canvas);
    if (!blob) {
      setStatus("Could not encode the PNG.");
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `forge-${style}-${size.id}${id ? `-${id}` : ""}.png`;
    link.click();
    URL.revokeObjectURL(url);
    setStatus(`Downloaded ${size.width}×${size.height}.`);
  };

  const copyImage = async () => {
    const canvas = canvasRef.current;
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
      try {
        const area = document.createElement("textarea");
        area.value = caption;
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        area.remove();
        setStatus("Caption copied.");
      } catch {
        setStatus("Couldn't copy the caption.");
      }
    }
  };

  const toggleTag = (tag: ThemeId) => {
    setTags((prev) => (prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]));
  };

  return (
    <div className="page generator">
      <section className="controls plate plate-heavy">
        <p className="eyebrow">The press</p>
        <h1 className="display display-small">Forge a plate</h1>
        <label className="field">
          <span className="field-label">From the rack</span>
          <select data-testid="quote-select" value={id} onChange={(event) => chooseQuote(event.target.value)}>
            <option value="">Custom plate</option>
            {QUOTES.map((quote) => (
              <option key={quote.id} value={quote.id}>
                {quote.author} — {quote.text.slice(0, 72)}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field-label">Line</span>
          <textarea
            data-testid="quote-text"
            value={text}
            onChange={(event) => setText(event.target.value)}
            rows={6}
            placeholder="Type the words to strike"
          />
        </label>
        <label className="field">
          <span className="field-label">Author</span>
          <input
            data-testid="quote-author"
            value={author}
            onChange={(event) => setAuthor(event.target.value)}
            placeholder="Unknown"
          />
        </label>

        <fieldset className="field">
          <legend className="field-label">Style</legend>
          <div className="swatches">
            {STYLES.map((item) => (
              <button
                key={item.id}
                type="button"
                className={style === item.id ? "swatch is-on" : "swatch"}
                data-testid={`style-${item.id}`}
                aria-pressed={style === item.id}
                onClick={() => setStyle(item.id)}
              >
                <span className={`swatch-chip swatch-${item.id}`} aria-hidden="true" />
                <span>
                  <strong>{item.label}</strong>
                  <small>{item.detail}</small>
                </span>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="field">
          <legend className="field-label">Plate size</legend>
          <div className="sizes">
            {SIZES.map((item) => (
              <button
                key={item.id}
                type="button"
                className={sizeId === item.id ? "chip is-on" : "chip"}
                data-testid={`size-${item.id}`}
                aria-pressed={sizeId === item.id}
                onClick={() => setSizeId(item.id)}
              >
                {item.label}
                <span className="size-dim">
                  {item.width}×{item.height}
                </span>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="field">
          <legend className="field-label">Caption tags</legend>
          <div className="chips">
            {THEMES.map((theme) => (
              <button
                key={theme.id}
                type="button"
                className="chip"
                aria-pressed={tags.includes(theme.id)}
                onClick={() => toggleTag(theme.id)}
              >
                {theme.label}
              </button>
            ))}
          </div>
        </fieldset>

        <label className="check">
          <input
            type="checkbox"
            checked={watermark}
            onChange={(event) => setWatermark(event.target.checked)}
          />
          <span>FORGE watermark</span>
        </label>

        <div className="action-row">
          <button type="button" className="btn btn-ember" data-testid="download" onClick={download} disabled={!ready}>
            Download PNG
          </button>
          <button type="button" className="btn btn-steel" data-testid="copy-image" onClick={copyImage} disabled={!ready}>
            Copy image
          </button>
          <button type="button" className="btn btn-steel" data-testid="copy-caption" onClick={copyCaption} disabled={!ready}>
            Copy caption
          </button>
        </div>
        <p className="status" role="status" data-testid="status">
          {status}
        </p>
        <pre className="caption-preview" data-testid="caption-preview">
          {caption}
        </pre>
      </section>

      <section className="preview-wrap plate">
        <div className="preview-frame">
          <div className="preview-sizer" style={{ "--plate-ratio": String(size.width / size.height) } as CSSProperties}>
            <canvas ref={canvasRef} data-testid="generator-canvas" role="img" aria-label="Quote plate preview" />
          </div>
        </div>
        <p className="preview-meta" data-testid="plate-meta">
          Export plate · {size.width} × {size.height}
          {fontSize ? ` · type fitted at ${fontSize}px` : ""}
          {watermark ? " · watermark on" : " · watermark off"}
        </p>
      </section>
    </div>
  );
}
