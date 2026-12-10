// Config for the one-time re-assess script only (npm run reassess, Decision 017).
// Dry run by default; with REASSESS_APPLY it makes real, paid Claude API calls and writes to the database.
import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  test: { include: ["scripts/reassess-untagged.ts"] },
});
