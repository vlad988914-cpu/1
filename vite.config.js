import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

import { stylePages } from "./scripts/style-pages.mjs";

export default defineConfig({
  plugins: [react(), {
    name: "graphite-pages",
    apply: "build",
    writeBundle({ dir }) {
      stylePages(dir);
    },
  }],
});
