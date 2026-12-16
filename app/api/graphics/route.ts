import { requireIdentity } from "../../../cursor/identity";
import { insertGraphic, listGallery, listMine, parseGraphicInput, toClient, viewerLabel } from "../../../src/server/graphics";
import { allowWrite, json, refused } from "../../../src/server/http";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  const scope = new URL(request.url).searchParams.get("scope");
  const rows = scope === "mine" ? await listMine(identity.sub) : await listGallery(identity.sub);
  return json({ graphics: rows.map((row) => toClient(row, identity.sub)) });
}

export async function POST(request: Request) {
  if (!allowWrite(request)) return refused();
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  const parsed = parseGraphicInput((await request.json().catch(() => null)) as never);
  if (!parsed.ok) return json({ error: parsed.error }, 400);
  const id = await insertGraphic(identity.sub, viewerLabel(identity), parsed.value);
  return json({ id, href: `/share/${id}` }, 201);
}
