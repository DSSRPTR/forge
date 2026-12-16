"use client";

import { useCallback, useEffect, useState } from "react";

export function useFavorites() {
  const [ids, setIds] = useState<string[]>([]);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    const response = await fetch("/api/favorites");
    if (!response.ok) {
      setError("Saved quotes could not be loaded.");
      return;
    }
    const body = (await response.json()) as { ids?: string[] };
    setIds(body.ids ?? []);
    setError("");
  }, []);

  useEffect(() => {
    void refresh().catch(() => setError("Saved quotes could not be loaded."));
  }, [refresh]);

  const toggle = useCallback(async (id: string) => {
    const saved = !ids.includes(id);
    setIds((prev) => (saved ? [...prev, id] : prev.filter((item) => item !== id)));
    const response = await fetch("/api/favorites", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ quoteId: id, saved }),
    });
    if (!response.ok) {
      setError("Could not update that saved quote.");
      await refresh();
    }
  }, [ids, refresh]);

  const has = useCallback((id: string) => ids.includes(id), [ids]);
  return { ids, toggle, has, error };
}
