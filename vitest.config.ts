import { defineConfig } from "vitest/config";
import path from "path";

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
