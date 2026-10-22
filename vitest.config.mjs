import inspector from "node:inspector";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

const root = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  plugins: [react()],
  oxc: { include: /\.jsx?$/, lang: "jsx" },
  resolve: {
    alias: {
      "@/": root,
      "server-only": `${root}__tests__/stubs/server-only.js`,
    },
  },
  test: {
    include: ["__tests__/**/*.test.{js,jsx}"],
    environment: "node",
    env: { API_URL: "http://api.test" },
    testTimeout: inspector.url() ? 0 : 5000,
    restoreMocks: true,
    unstubGlobals: true,
  },
});
