import { defineConfig } from "vitest/config";

export default defineConfig({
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
