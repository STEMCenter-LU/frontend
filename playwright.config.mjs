import inspector from "node:inspector";
import os from "node:os";
import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

// full-stack tests: the team's account service (on a throwaway database) + this app, driven through a browser
// the backend is a separate local repo, point BACKEND_DIR at it if it lives somewhere else
const BACKEND_DIR = process.env.BACKEND_DIR ?? path.join(os.homedir(), "Projects/STEMCenter/team-backend");
const API_PORT = 4100;
const LISTING_PORT = 4102;
const WEB_PORT = 3100;

// the backend writes emails here instead of sending them, tests read the links back
process.env.E2E_OUTBOX = path.resolve("test-results/outbox.jsonl");

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  // no time limit while paused on a breakpoint (Debug in the IDE)
  timeout: inspector.url() ? 0 : 60_000,
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  // own ports, so these never touch the dev servers on 3000/4001
  webServer: [
    {
      // run directly rather than `deno task account-dev`, so no .env file or --watch gets in the way
      // needs Mongo on 27017 (the stemcenter-mongo container)
      // --allow-write for the email outbox
      command: "deno run --allow-net --allow-sys --allow-read --allow-write --allow-env service/account/server.ts",
      cwd: BACKEND_DIR,
      // no health route yet, so wait for the port to open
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
      // listing service, same throwaway database (it reads the account service's sessions from it)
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
      // a production build, like real users get (dev mode hides the page until its JS loads)
      command: `next build && next start --port ${WEB_PORT}`,
      url: `http://localhost:${WEB_PORT}`,
      env: { API_URL: `http://localhost:${API_PORT}`, LISTING_API_URL: `http://localhost:${LISTING_PORT}`, NEXT_DIST_DIR: ".next-e2e" },
      timeout: 120_000,
    },
  ],
});
