import type { StyleId } from "./presets";

const TEXT_FONT = 'Arial, "Helvetica Neue", sans-serif';
const DISPLAY_FONT = 'Impact, "Arial Narrow", "Arial Black", Arial, sans-serif';

export type RenderOptions = {
  text: string;
  author: string;
  style: StyleId;
  width: number;
  height: number;
  watermark: boolean;
  background?: CanvasImageSource | null;
};

type Palette = {
  bgTop: string;
  bgMid: string;
  bgBot: string;
  text: string;
  author: string;
  accent: string;
  flameOuter: string;
  flameMid: string;
  spark: string;
  seam: string;
  vignette: string;
  cool: boolean;
};

const PALETTES: Record<StyleId, Palette> = {
  ember: {
    bgTop: "#14110e",
    bgMid: "#1c1814",
    bgBot: "#2a1810",
    text: "#f6f1e7",
    author: "#ffc27a",
    accent: "#ff6a1a",
    flameOuter: "rgba(176, 42, 0, 0.95)",
    flameMid: "#ff6a1a",
    spark: "#ffb15a",
    seam: "rgba(255, 90, 20, 0.5)",
    vignette: "rgba(0, 0, 0, 0.62)",
    cool: false,
  },
  molten: {
    bgTop: "#1a0806",
    bgMid: "#3a0e09",
    bgBot: "#5a140c",
    text: "#fff8f1",
    author: "#ffe1b8",
    accent: "#ff3b12",
    flameOuter: "rgba(255, 50, 0, 0.95)",
    flameMid: "#ffb000",
    spark: "#ffd27a",
    seam: "rgba(255, 40, 0, 0.62)",
    vignette: "rgba(40, 0, 0, 0.55)",
    cool: false,
  },
  "cold-steel": {
    bgTop: "#10161b",
    bgMid: "#1a262e",
    bgBot: "#243640",
    text: "#eef3f6",
    author: "#b7dbe6",
    accent: "#8ec8d8",
    flameOuter: "rgba(70, 120, 140, 0.7)",
    flameMid: "#d5e6ee",
    spark: "#d5e4ec",
    seam: "rgba(255, 106, 26, 0.55)",
    vignette: "rgba(0, 0, 0, 0.5)",
    cool: true,
  },
};

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, size: number): string[] {
  ctx.font = `700 ${size}px ${TEXT_FONT}`;
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";

  const pushWord = (word: string) => {
    if (ctx.measureText(word).width <= maxWidth) {
      if (!line) {
        line = word;
        return;
      }
      const next = `${line} ${word}`;
      if (ctx.measureText(next).width <= maxWidth) line = next;
      else {
        lines.push(line);
        line = word;
      }
      return;
    }
    if (line) {
      lines.push(line);
      line = "";
    }
    let chunk = "";
    for (const char of word) {
      const next = chunk + char;
      if (ctx.measureText(next).width > maxWidth && chunk) {
        lines.push(chunk);
        chunk = char;
      } else chunk = next;
    }
    line = chunk;
  };

  for (const word of words) pushWord(word);
  if (line) lines.push(line);
  return lines.length ? lines : [""];
}

function fitQuote(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxHeight: number) {
  const cap = Math.max(20, Math.floor(Math.min(maxWidth * 0.088, maxHeight * 0.72)));
  let low = 18;
  let high = Math.max(18, cap);
  let best = { size: 18, lines: wrapLines(ctx, text, maxWidth, 18) };
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const lines = wrapLines(ctx, text, maxWidth, mid);
    const block = lines.length * mid * 1.16;
    const widest = Math.max(...lines.map((item) => {
      ctx.font = `700 ${mid}px ${TEXT_FONT}`;
      return ctx.measureText(item).width;
    }));
    if (block <= maxHeight && widest <= maxWidth + 1) {
      best = { size: mid, lines };
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return best;
}

function drawFlames(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  flameHeight: number,
  rng: () => number,
  palette: Palette,
) {
  const count = 9;
  for (let i = 0; i < count; i += 1) {
    const center = (width / (count - 1)) * i + (rng() - 0.5) * width * 0.03;
    const flameWidth = width * (0.14 + rng() * 0.1);
    const flame = flameHeight * (0.55 + rng() * 0.6);
    ctx.save();
    ctx.translate(center - flameWidth / 2, height - flame);
    ctx.beginPath();
    ctx.moveTo(0, flame);
    ctx.bezierCurveTo(flameWidth * 0.16, flame * 0.58, flameWidth * 0.22, flame * 0.32, flameWidth * 0.4, flame * 0.12);
    ctx.quadraticCurveTo(flameWidth * 0.5, -flame * 0.04, flameWidth * 0.6, flame * 0.16);
    ctx.bezierCurveTo(flameWidth * 0.74, flame * 0.38, flameWidth * 0.82, flame * 0.52, flameWidth, flame);
    ctx.closePath();
    const gradient = ctx.createLinearGradient(0, flame, 0, 0);
    gradient.addColorStop(0, palette.flameOuter);
    gradient.addColorStop(0.5, palette.flameMid);
    gradient.addColorStop(1, "rgba(255, 236, 210, 0)");
    ctx.fillStyle = gradient;
    ctx.globalAlpha = palette.cool ? 0.28 + rng() * 0.2 : 0.5 + rng() * 0.35;
    ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  const glow = ctx.createRadialGradient(width / 2, height, width * 0.05, width / 2, height, width * 0.55);
  glow.addColorStop(0, palette.seam);
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);
}

function drawSparks(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  rng: () => number,
  palette: Palette,
) {
  const count = 48;
  const scale = width / 1080;
  for (let i = 0; i < count; i += 1) {
    const x = rng() * width;
    const y = rng() * height * 0.96;
    const radius = (0.6 + rng() * 2.1) * scale;
    ctx.beginPath();
    ctx.fillStyle = palette.spark;
    ctx.globalAlpha = 0.2 + rng() * 0.75;
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    if (rng() > 0.72) {
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = palette.spark;
      ctx.lineWidth = Math.max(1, scale);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rng() - 0.5) * 14 * scale, y - (8 + rng() * 26) * scale);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

function drawRivet(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  const gradient = ctx.createRadialGradient(x - radius * 0.35, y - radius * 0.35, radius * 0.1, x, y, radius);
  gradient.addColorStop(0, "#f4f6f8");
  gradient.addColorStop(0.45, "#8e959e");
  gradient.addColorStop(1, "#24282e");
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.28, 0, Math.PI * 2);
  ctx.fillStyle = "#16191d";
  ctx.fill();
}

function drawPlateHardware(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const margin = Math.round(Math.min(width, height) * 0.03);
  ctx.strokeStyle = "rgba(214, 206, 192, 0.38)";
  ctx.lineWidth = Math.max(2, width / 480);
  ctx.strokeRect(margin, margin, width - margin * 2, height - margin * 2);
  ctx.strokeStyle = "rgba(0, 0, 0, 0.45)";
  ctx.lineWidth = Math.max(4, width / 220);
  const inner = margin + Math.round(width / 90);
  ctx.strokeRect(inner, inner, width - inner * 2, height - inner * 2);

  const radius = Math.max(7, Math.round(Math.min(width, height) * 0.011));
  const inset = margin * 0.72;
  const points = [
    [inset, inset],
    [width / 2, inset],
    [width - inset, inset],
    [inset, height / 2],
    [width - inset, height / 2],
    [inset, height - inset],
    [width / 2, height - inset],
    [width - inset, height - inset],
  ];
  for (const [x, y] of points) drawRivet(ctx, x, y, radius);
}

export async function ensureForgeFonts(): Promise<void> {
  if (typeof document === "undefined" || !document.fonts) return;
  await document.fonts.ready;
}

export function renderQuote(canvas: HTMLCanvasElement, options: RenderOptions): { fontSize: number } {
  const { width, height } = options;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return { fontSize: 0 };

  const palette = PALETTES[options.style];
  const rng = mulberry32(hashString(`${options.style}|${options.text}|${options.author}|${width}x${height}`));
  const flameHeight = Math.min(height * 0.24, width * 0.3);

  if (options.background) {
    const image = options.background;
    const sourceWidth = "width" in image ? Number(image.width) : width;
    const sourceHeight = "height" in image ? Number(image.height) : height;
    const scale = Math.max(width / sourceWidth, height / sourceHeight);
    const drawnWidth = sourceWidth * scale;
    const drawnHeight = sourceHeight * scale;
    ctx.drawImage(image, (width - drawnWidth) / 2, (height - drawnHeight) / 2, drawnWidth, drawnHeight);
  }
  const background = ctx.createLinearGradient(0, 0, 0, height);
  background.addColorStop(0, palette.bgTop);
  background.addColorStop(0.55, palette.bgMid);
  background.addColorStop(1, palette.bgBot);
  ctx.fillStyle = background;
  ctx.globalAlpha = options.background ? 0.62 : 1;
  ctx.fillRect(0, 0, width, height);
  ctx.globalAlpha = 1;

  for (let y = 0; y < height; y += 2) {
    const shade = rng();
    ctx.strokeStyle = `rgba(255,255,255,${0.012 + shade * 0.028})`;
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(width, y + 0.5);
    ctx.stroke();
  }

  ctx.fillStyle = "rgba(0,0,0,0.28)";
  for (let i = 0; i < 160; i += 1) ctx.fillRect(rng() * width, rng() * height, 1.4, 1.4);
  ctx.fillStyle = "rgba(255,255,255,0.05)";
  for (let i = 0; i < 90; i += 1) ctx.fillRect(rng() * width, rng() * height, 1.2, 1.2);

  const sheen = ctx.createLinearGradient(0, 0, width, height * 0.6);
  sheen.addColorStop(0, "rgba(255,255,255,0.06)");
  sheen.addColorStop(0.35, "rgba(255,255,255,0)");
  sheen.addColorStop(1, "rgba(0,0,0,0.2)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, width, height);

  drawFlames(ctx, width, height, flameHeight, rng, palette);
  drawSparks(ctx, width, height, rng, palette);

  if (palette.cool) {
    ctx.fillStyle = palette.seam;
    const seamY = height - Math.max(8, height * 0.012);
    ctx.fillRect(width * 0.12, seamY, width * 0.76, Math.max(4, height * 0.006));
  }

  const vignette = ctx.createRadialGradient(width / 2, height * 0.42, width * 0.15, width / 2, height * 0.48, width * 0.78);
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, palette.vignette);
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);

  const veil = ctx.createLinearGradient(0, height * 0.12, 0, height * 0.84);
  veil.addColorStop(0, "rgba(0,0,0,0)");
  veil.addColorStop(0.22, "rgba(6,6,8,0.28)");
  veil.addColorStop(0.62, "rgba(6,6,8,0.4)");
  veil.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, width, height);

  drawPlateHardware(ctx, width, height);

  const quote = options.text.trim();
  const padX = Math.round(width * 0.1);
  const maxWidth = width - padX * 2;
  const regionTop = Math.round(height * 0.16);
  const regionBottom = Math.round(height - flameHeight * 0.5);
  const maxHeight = Math.max(80, regionBottom - regionTop);
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.letterSpacing = "0px";

  const kickerSize = Math.max(18, Math.round(width * 0.028));
  ctx.font = `400 ${kickerSize}px ${DISPLAY_FONT}`;
  ctx.fillStyle = palette.accent;
  ctx.letterSpacing = `${Math.round(kickerSize * 0.18)}px`;
  ctx.fillText("STRUCK  IN  THE  FORGE", width / 2, Math.round(height * 0.078));
  ctx.letterSpacing = "0px";

  if (!quote) {
    const promptSize = Math.max(28, Math.round(width * 0.045));
    ctx.font = `400 ${promptSize}px ${DISPLAY_FONT}`;
    ctx.fillStyle = palette.text;
    ctx.letterSpacing = `${Math.round(promptSize * 0.08)}px`;
    ctx.fillText("SET A LINE TO STRIKE", width / 2, height * 0.42);
    ctx.letterSpacing = "0px";
    if (options.watermark) drawWatermark(ctx, width, palette);
    return { fontSize: 0 };
  }

  const authorBand = Math.round(Math.max(36, height * 0.07));
  const fitted = fitQuote(ctx, quote, maxWidth, maxHeight - authorBand);
  const lineHeight = fitted.size * 1.16;
  const blockHeight = fitted.lines.length * lineHeight + authorBand;
  let y = regionTop + Math.max(0, (maxHeight - blockHeight) / 2);

  ctx.font = `700 ${fitted.size}px ${TEXT_FONT}`;
  ctx.fillStyle = palette.text;
  ctx.shadowColor = options.style === "molten" ? "rgba(255, 70, 20, 0.45)" : "rgba(0,0,0,0.7)";
  ctx.shadowBlur = options.style === "molten" ? 16 : 0;
  ctx.shadowOffsetY = Math.max(2, fitted.size * 0.035);
  for (const line of fitted.lines) {
    ctx.fillText(line, width / 2, y);
    y += lineHeight;
  }
  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  y += Math.round(fitted.size * 0.22);
  const ruleWidth = Math.min(maxWidth * 0.34, width * 0.28);
  const rule = ctx.createLinearGradient(width / 2 - ruleWidth / 2, 0, width / 2 + ruleWidth / 2, 0);
  rule.addColorStop(0, "rgba(0,0,0,0)");
  rule.addColorStop(0.5, palette.accent);
  rule.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = rule;
  ctx.fillRect(width / 2 - ruleWidth / 2, y, ruleWidth, Math.max(3, Math.round(height * 0.004)));

  const author = (options.author.trim() || "Unknown").toUpperCase();
  let authorSize = Math.round(Math.min(width * 0.04, fitted.size * 0.52));
  authorSize = Math.max(18, authorSize);
  ctx.fillStyle = palette.author;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  const authorY = y + Math.round(height * 0.018);
  while (authorSize > 14) {
    ctx.font = `400 ${authorSize}px ${DISPLAY_FONT}`;
    ctx.letterSpacing = `${Math.round(authorSize * 0.12)}px`;
    if (ctx.measureText(author).width <= maxWidth) break;
    authorSize -= 2;
  }
  ctx.fillText(author, width / 2, authorY);
  ctx.letterSpacing = "0px";

  if (options.watermark) drawWatermark(ctx, width, palette);
  return { fontSize: fitted.size };
}

function drawWatermark(ctx: CanvasRenderingContext2D, width: number, palette: Palette) {
  const size = Math.max(16, Math.round(width * 0.032));
  const margin = Math.round(width * 0.055);
  ctx.font = `400 ${size}px ${DISPLAY_FONT}`;
  ctx.fillStyle = palette.text;
  ctx.globalAlpha = 0.48;
  ctx.textAlign = "right";
  ctx.textBaseline = "top";
  ctx.letterSpacing = `${Math.round(size * 0.08)}px`;
  ctx.fillText("FORGE", width - margin, margin);
  ctx.globalAlpha = 1;
  ctx.letterSpacing = "0px";
}
