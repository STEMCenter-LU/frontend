import inspector from "node:inspector";
import os from "node:os";
import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

const BACKEND_DIR = process.env.BACKEND_DIR ?? path.join(os.homedir(), "Projects/STEMCenter/team-backend");
const API_PORT = 4100;
const LISTING_PORT = 4102;
const WEB_PORT = 3100;

process.env.E2E_OUTBOX = path.resolve("test-results/outbox.jsonl");

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  timeout: inspector.url() ? 0 : 60_000,
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "deno run --allow-net --allow-sys --allow-read --allow-write --allow-env service/account/server.ts",
      cwd: BACKEND_DIR,
      port: API_PORT,
      env: {
        PORT: String(API_PORT),
        MONGO_CONNECTION: "mongodb://127.0.0.1:27017/stemcenter_e2e",
        TRUST_PROXY: "false",
        FRONTEND_URL: `http://localhost:${WEB_PORT}`,
        EMAIL_OUTBOX: process.env.E2E_OUTBOX,
      },
      timeout: 120_000,
      stdout: "pipe",
    },
    {
      command: "deno run --allow-net --allow-sys --allow-read --allow-env service/listing/server.ts",
      cwd: BACKEND_DIR,
      port: LISTING_PORT,
      env: {
        PORT: String(LISTING_PORT),
        MONGO_CONNECTION: "mongodb://127.0.0.1:27017/stemcenter_e2e",
        TRUST_PROXY: "false",
      },
      timeout: 120_000,
      stdout: "pipe",
    },
    {
      command: `next build && next start --port ${WEB_PORT}`,
      url: `http://localhost:${WEB_PORT}`,
      env: { API_URL: `http://localhost:${API_PORT}`, LISTING_API_URL: `http://localhost:${LISTING_PORT}`, NEXT_DIST_DIR: ".next-e2e" },
      timeout: 120_000,
    },
  ],
});
