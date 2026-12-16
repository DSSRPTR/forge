import { randomBytes } from "node:crypto";
import { libraryById } from "../lib/backgrounds";
import { isStyle, SIZES, type StyleId } from "../lib/presets";
import { sql } from "./db";

export type BackgroundKind = "none" | "library" | "upload" | "generated";

export type GraphicRow = {
  id: string;
  owner_sub: string;
  owner_name: string;
  quote_id: string | null;
  body: string;
  author: string;
  style: string;
  width: number;
  height: number;
  watermark: boolean;
  background_kind: string;
  background_id: string | null;
  published: boolean;
  created_at: string | Date;
  pinned: boolean;
};

const MAX_B64 = 2_000_000;

export function newGraphicId(): string {
  return randomBytes(9).toString("base64url");
}

export function viewerLabel(identity: { name: string; kind: string }): string {
  const name = identity.name.trim();
  if (identity.kind === "key") return name || "API key";
  return name || "Forge hand";
}

function sizeAllowed(width: number, height: number): boolean {
  return SIZES.some((size) => size.width === width && size.height === height);
}

export function backgroundUrl(row: { id: string; background_kind: string; background_id: string | null }): string | null {
  if (row.background_kind === "library") return libraryById(row.background_id)?.file ?? null;
  if (row.background_kind === "upload" || row.background_kind === "generated") return `/api/graphics/${row.id}/background`;
  return null;
}

export function toClient(row: GraphicRow, viewerSub: string) {
  return {
    id: row.id,
    ownerName: row.owner_name,
    mine: row.owner_sub === viewerSub,
    quoteId: row.quote_id,
    text: row.body,
    author: row.author,
    style: row.style,
    width: Number(row.width),
    height: Number(row.height),
    watermark: Boolean(row.watermark),
    backgroundKind: row.background_kind,
    backgroundId: row.background_id,
    backgroundUrl: backgroundUrl(row),
    published: Boolean(row.published),
    pinned: Boolean(row.pinned),
    createdAt: new Date(row.created_at).toISOString(),
  };
}

const SELECT = `select g.id, g.owner_sub, g.owner_name, g.quote_id, g.body, g.author, g.style, g.width, g.height,
  g.watermark, g.background_kind, g.background_id, g.published, g.created_at,
  exists(select 1 from pins p where p.graphic_id = g.id and p.owner_sub = $1) as pinned
  from graphics g`;

export async function listGallery(viewerSub: string): Promise<GraphicRow[]> {
  return sql<GraphicRow>(`${SELECT} where g.published = true order by g.created_at desc limit 60`, [viewerSub]);
}

export async function listMine(viewerSub: string): Promise<GraphicRow[]> {
  return sql<GraphicRow>(
    `${SELECT} where g.owner_sub = $1 or exists(select 1 from pins p where p.graphic_id = g.id and p.owner_sub = $1)
     order by g.created_at desc limit 80`,
    [viewerSub],
  );
}

export async function getGraphic(id: string, viewerSub: string): Promise<GraphicRow | null> {
  const rows = await sql<GraphicRow>(`${SELECT} where g.id = $2`, [viewerSub, id]);
  return rows[0] ?? null;
}

type Incoming = {
  text?: unknown;
  author?: unknown;
  quoteId?: unknown;
  style?: unknown;
  width?: unknown;
  height?: unknown;
  watermark?: unknown;
  backgroundKind?: unknown;
  backgroundId?: unknown;
  backgroundDataUrl?: unknown;
  published?: unknown;
};

export function parseGraphicInput(input: Incoming): { ok: true; value: ParsedGraphic } | { ok: false; error: string } {
  const text = typeof input.text === "string" ? input.text.trim() : "";
  if (text.length < 2 || text.length > 500) return { ok: false, error: "The line is missing." };
  const author = (typeof input.author === "string" ? input.author.trim() : "") || "Unknown";
  if (author.length > 80) return { ok: false, error: "Author name is too long." };
  if (typeof input.style !== "string" || !isStyle(input.style)) return { ok: false, error: "Unknown plate style." };
  const width = Number(input.width);
  const height = Number(input.height);
  if (!sizeAllowed(width, height)) return { ok: false, error: "Unknown plate size." };
  const kind = input.backgroundKind;
  if (kind !== "none" && kind !== "library" && kind !== "upload" && kind !== "generated") {
    return { ok: false, error: "Unknown background." };
  }
  let backgroundId: string | null = typeof input.backgroundId === "string" ? input.backgroundId : null;
  let backgroundB64: string | null = null;
  if (kind === "library") {
    if (!libraryById(backgroundId)) return { ok: false, error: "That library plate is not on the rack." };
  } else if (kind === "upload" || kind === "generated") {
    const raw = typeof input.backgroundDataUrl === "string" ? input.backgroundDataUrl : "";
    const match = raw.match(/^data:image\/(?:jpeg|jpg|png);base64,([A-Za-z0-9+/=]+)$/);
    const b64 = match?.[1] ?? "";
    if (!b64 || b64.length > MAX_B64) return { ok: false, error: "The background image is missing or too large." };
    const bytes = Buffer.from(b64, "base64");
    const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8;
    const png = bytes[0] === 0x89 && bytes[1] === 0x50;
    if (!jpeg && !png) return { ok: false, error: "Backgrounds must be JPEG or PNG." };
    backgroundB64 = b64;
    backgroundId = null;
  } else {
    backgroundId = null;
  }
  return {
    ok: true,
    value: {
      text,
      author,
      quoteId: typeof input.quoteId === "string" ? input.quoteId.slice(0, 40) : null,
      style: input.style,
      width,
      height,
      watermark: input.watermark !== false,
      backgroundKind: kind,
      backgroundId,
      backgroundB64,
      published: input.published === true,
    },
  };
}

type ParsedGraphic = {
  text: string;
  author: string;
  quoteId: string | null;
  style: StyleId;
  width: number;
  height: number;
  watermark: boolean;
  backgroundKind: BackgroundKind;
  backgroundId: string | null;
  backgroundB64: string | null;
  published: boolean;
};

export async function insertGraphic(ownerSub: string, ownerName: string, value: ParsedGraphic): Promise<string> {
  const id = newGraphicId();
  await sql(
    `insert into graphics
      (id, owner_sub, owner_name, quote_id, body, author, style, width, height, watermark, background_kind, background_id, background_b64, published)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
    [
      id,
      ownerSub,
      ownerName,
      value.quoteId,
      value.text,
      value.author,
      value.style,
      value.width,
      value.height,
      value.watermark,
      value.backgroundKind,
      value.backgroundId,
      value.backgroundB64,
      value.published,
    ],
  );
  return id;
}
