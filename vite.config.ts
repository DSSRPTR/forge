import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Relative base so a static host can serve the build from any folder.
export default defineConfig({
  plugins: [react()],
  base: "./",
});
