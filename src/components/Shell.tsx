"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { SparkField } from "./SparkField";

export function Shell({ children }: { children: ReactNode }) {
  const [note, setNote] = useState("");
  useEffect(() => {
    void fetch("/api/me")
      .then((response) => response.json())
      .then((body: { simulated?: boolean; name?: string }) => {
        if (body.simulated) setNote(`Local preview uses a simulated viewer${body.name ? ` (${body.name})` : ""}.`);
      })
      .catch(() => undefined);
  }, []);
  return (
    <>
      <SparkField />
      <div className="app-shell">
        <a className="skip" href="#content">
          Skip to content
        </a>
        <Header />
        {note ? <p className="sim-note">{note}</p> : null}
        <main id="content">{children}</main>
        <Footer />
      </div>
    </>
  );
}
