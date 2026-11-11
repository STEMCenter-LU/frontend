import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const root = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": root,
    },
  },
  test: {
    environment: "node",
    include: ["__tests__/**/*.test.js"],
    env: {
      LISTING_SERVICE_URL: "http://listing.test",
      ACCOUNT_SERVICE_URL: "http://account.test",
    },
    restoreMocks: true,
  },
});
