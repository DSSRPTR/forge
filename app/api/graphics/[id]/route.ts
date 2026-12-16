import { requireIdentity } from "../../../../cursor/identity";
import { getGraphic, toClient } from "../../../../src/server/graphics";
import { sql } from "../../../../src/server/db";
import { allowWrite, json, refused } from "../../../../src/server/http";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  const { id } = await context.params;
  const row = await getGraphic(id, identity.sub);
  if (!row) return json({ error: "That plate is not on the wall." }, 404);
  return json({ graphic: toClient(row, identity.sub) });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!allowWrite(request)) return refused();
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as { published?: unknown } | null;
  if (typeof body?.published !== "boolean") return json({ error: "Missing publish flag." }, 400);
  const updated = await sql(
    "update graphics set published = $1 where id = $2 and owner_sub = $3 returning id",
    [body.published, id, identity.sub],
  );
  if (!updated.length) return json({ error: "That plate is not yours." }, 404);
  return json({ ok: true });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!allowWrite(request)) return refused();
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  const { id } = await context.params;
  const removed = await sql("delete from graphics where id = $1 and owner_sub = $2 returning id", [id, identity.sub]);
  if (!removed.length) return json({ error: "That plate is not yours." }, 404);
  return json({ ok: true });
}
