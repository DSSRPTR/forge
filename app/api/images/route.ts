import { requireIdentity } from "../../../cursor/identity";
import { BACKGROUND_MOODS } from "../../../src/lib/backgrounds";
import { allowWrite, json, refused } from "../../../src/server/http";

export const dynamic = "force-dynamic";

const hits = globalThis as unknown as { imageHits?: Map<string, number> };

export async function POST(request: Request) {
  if (!allowWrite(request)) return refused();
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  const body = (await request.json().catch(() => null)) as { subject?: unknown; mood?: unknown } | null;
  const subject = typeof body?.subject === "string" ? body.subject.trim().slice(0, 280) : "";
  const mood = typeof body?.mood === "string" && (BACKGROUND_MOODS as readonly string[]).includes(body.mood) ? body.mood : "Fiery";
  const key = process.env.OPENAI_API_KEY?.trim() ?? "";
  if (!key) {
    return json(
      { error: "unconfigured", message: "Custom backgrounds need OPENAI_API_KEY on the server. The built-in library still works." },
      503,
    );
  }
  hits.imageHits ??= new Map();
  const now = Date.now();
  const previous = hits.imageHits.get(identity.sub) ?? 0;
  if (now - previous < 12000) return json({ error: "slow_down" }, 429);
  hits.imageHits.set(identity.sub, now);
  const prompt = [
    subject || "A quiet industrial scene with room for type",
    `Mood: ${mood}.`,
    "Dark moody cinematic style with a charcoal steel and glowing ember-orange color palette.",
    "Large calm dark empty area in the center so quote text can be overlaid.",
    "No text, no letters, no numbers, no logos, no watermark, no frame.",
  ].join(" ");
  const upstream = await fetch("https://api.openai.com/v1/images/generations", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({ model: "dall-e-3", prompt, n: 1, size: "1024x1024", response_format: "b64_json" }),
  });
  const payload = (await upstream.json().catch(() => null)) as { data?: { b64_json?: string }[]; error?: { message?: string } } | null;
  const b64 = payload?.data?.[0]?.b64_json;
  if (!upstream.ok || !b64) {
    const message = (payload?.error?.message ?? "The image service did not return a picture.").slice(0, 240);
    return json({ error: "upstream", message }, 502);
  }
  return json({ dataUrl: `data:image/png;base64,${b64}` });
}
