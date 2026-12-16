import { Suspense } from "react";
import { BatchPress } from "../../src/components/BatchPress";

export default function Page() {
  return (
    <Suspense fallback={<p className="count-line">Setting the anvil…</p>}>
      <BatchPress />
    </Suspense>
  );
}
