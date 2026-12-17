import { defineConfig } from "vitest/config";
import path from "path";

// Run tests through `npm run test*` (scripts/vitest.mjs), not bare `npx vitest`:
// the wrapper works around a Vitest 5 Windows drive-letter bug.

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "client", "src"),
      "@shared": path.resolve(__dirname, "shared"),
    },
  },
  test: {
    environment: "node",
    // Function tests live in test/functions: Netlify deploys every file in
    // netlify/functions as a function, so tests must not be put there.
    include: ["shared/**/*.test.ts", "test/**/*.test.ts", "client/src/**/*.test.{ts,tsx}"],
    restoreMocks: true,
    coverage: {
      provider: "v8",
      include: ["shared/**/*.ts", "netlify/**/*.{ts,mts}"],
      exclude: ["**/*.test.ts"],
      reporter: ["text", "json-summary", "html"],
    },
  },
});
