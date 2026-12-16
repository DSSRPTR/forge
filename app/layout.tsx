import type { ReactNode } from "react";
import { Shell } from "../src/components/Shell";
import "../src/index.css";

export const metadata = {
  title: "Forge — Quote Foundry",
  description: "Browse motivational lines and strike them into steel plates you can save, share, and hang in the gallery.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
