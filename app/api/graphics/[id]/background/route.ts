import { requireIdentity } from "../../../../../cursor/identity";
import { sql } from "../../../../../src/server/db";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  const { id } = await context.params;
  const rows = await sql<{ background_kind: string; background_b64: string | null }>(
    "select background_kind, background_b64 from graphics where id = $1",
    [id],
  );
  const row = rows[0];
  if (!row?.background_b64 || (row.background_kind !== "upload" && row.background_kind !== "generated")) {
    return new Response("Not found", { status: 404, headers: { "cache-control": "private, no-store" } });
  }
  const bytes = Buffer.from(row.background_b64, "base64");
  const png = bytes[0] === 0x89 && bytes[1] === 0x50;
  return new Response(bytes, {
    headers: {
      "content-type": png ? "image/png" : "image/jpeg",
      "cache-control": "private, no-store",
    },
  });
}
