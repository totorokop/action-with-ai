import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "jsdom",
    globals: true,
    includeSource: ["src/**/*.{js,ts}"],
    setupFiles: ["./src/test/setup.ts"],
  },
});
