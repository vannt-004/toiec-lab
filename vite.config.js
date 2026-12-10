import { defineConfig } from "vite";
import { copyFileSync } from "node:fs";
export default defineConfig({
  base: "./",
  plugins: [
    {
      name: "preserve-existing-content",
      closeBundle() {
        for (const file of [
          "legacy-router.js",
          "grammar.js",
          "ets-2026-data.js",
          "legacy-base.css",
          "collections-data.js",
          "source-mode.js",
        ])
          copyFileSync(file, `dist/${file}`);
      },
    },
  ],
});
