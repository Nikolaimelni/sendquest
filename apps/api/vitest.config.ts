import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    // Each file boots its own workerd with an in-memory D1, which takes a few seconds on Windows.
    hookTimeout: 30_000,
  },
});
