import { requireIdentity } from "../../../cursor/identity";
import { sql } from "../../../src/server/db";
import { allowWrite, json, refused } from "../../../src/server/http";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!allowWrite(request)) return refused();
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  const body = (await request.json().catch(() => null)) as { graphicId?: unknown; pinned?: unknown } | null;
  const graphicId = typeof body?.graphicId === "string" ? body.graphicId : "";
  if (!/^[A-Za-z0-9_-]{8,24}$/.test(graphicId)) return json({ error: "Unknown plate." }, 400);
  const found = await sql("select id from graphics where id = $1", [graphicId]);
  if (!found.length) return json({ error: "That plate is not on the wall." }, 404);
  if (body?.pinned === false) {
    await sql("delete from pins where owner_sub = $1 and graphic_id = $2", [identity.sub, graphicId]);
  } else {
    await sql(
      "insert into pins (owner_sub, graphic_id) values ($1, $2) on conflict do nothing",
      [identity.sub, graphicId],
    );
  }
  return json({ ok: true });
}
