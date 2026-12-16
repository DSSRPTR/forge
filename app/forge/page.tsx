import { Suspense } from "react";
import { Generator } from "../../src/components/Generator";

export default function Page() {
  return (
    <Suspense fallback={<p className="count-line">Heating the press…</p>}>
      <Generator />
    </Suspense>
  );
}
