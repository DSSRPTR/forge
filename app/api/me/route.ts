import { getIdentity } from "../../../cursor/identity";
import { json } from "../../../src/server/http";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const identity = await getIdentity(request);
  if (!identity.verified) return json({ name: "", simulated: false, signedIn: false });
  return json({
    name: identity.name,
    kind: identity.kind,
    simulated: identity.simulated,
    signedIn: true,
  });
}
