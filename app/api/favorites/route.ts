import { requireIdentity } from "../../../cursor/identity";
import { sql } from "../../../src/server/db";
import { allowWrite, json, refused } from "../../../src/server/http";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  const rows = await sql<{ quote_id: string }>(
    "select quote_id from quote_favorites where owner_sub = $1 order by created_at desc",
    [identity.sub],
  );
  return json({ ids: rows.map((row) => row.quote_id) });
}

export async function POST(request: Request) {
  if (!allowWrite(request)) return refused();
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  const body = (await request.json().catch(() => null)) as { quoteId?: unknown; saved?: unknown } | null;
  const quoteId = typeof body?.quoteId === "string" ? body.quoteId : "";
  if (!/^q-[a-f0-9]{10}$/.test(quoteId)) return json({ error: "Unknown quote." }, 400);
  if (body?.saved === false) {
    await sql("delete from quote_favorites where owner_sub = $1 and quote_id = $2", [identity.sub, quoteId]);
  } else {
    await sql(
      "insert into quote_favorites (owner_sub, quote_id) values ($1, $2) on conflict do nothing",
      [identity.sub, quoteId],
    );
  }
  return json({ ok: true });
}
