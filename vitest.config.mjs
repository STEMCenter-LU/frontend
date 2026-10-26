import inspector from "node:inspector";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

const root = fileURLToPath(new URL(".", import.meta.url));

// frontend-only tests: models, controllers and client components, with the backend mocked out
export default defineConfig({
  plugins: [react()],
  // components use JSX in .js files
  oxc: { include: /\.jsx?$/, lang: "jsx" },
  resolve: {
    alias: {
      "@/": root,
      // the real package throws outside a React Server Components build
      "server-only": `${root}__tests__/stubs/server-only.js`,
    },
  },
  test: {
    include: ["__tests__/**/*.test.{js,jsx}"],
    environment: "node",
    env: { API_URL: "http://api.test" },
    // no time limit while paused on a breakpoint (Debug in the IDE)
    testTimeout: inspector.url() ? 0 : 5000,
    restoreMocks: true,
    unstubGlobals: true,
  },
});
