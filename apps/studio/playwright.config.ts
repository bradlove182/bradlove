import { resolve } from "node:path"

import { defineConfig } from "@playwright/test"

import { failingStudio, studioDevServer } from "./dev-servers"

const local = process.env.STUDIO_LOCAL === "1"
const localURL = `http://localhost:${studioDevServer.port}`
const baseURL = local ? localURL : (process.env.STUDIO_URL ?? "https://proto.dev.bradlove.dev")

export default defineConfig({
    testDir: "./tests",
    testMatch: "**/*.browser.ts",
    workers: 1,
    use: {
        baseURL,
        browserName: "chromium",
        headless: true,
    },
    webServer: local
        ? [
              {
                  command: "bun alchemy dev --include ControlPlane --include StudioDev",
                  cwd: resolve(import.meta.dirname, "../.."),
                  url: localURL,
                  reuseExistingServer: !process.env.CI,
              },
              {
                  command: `bun run dev --port ${failingStudio.port}`,
                  url: `http://localhost:${failingStudio.port}`,
                  env: {
                      CONTROL_PLANE_URL: `http://127.0.0.1:${failingStudio.controlPlanePort}`,
                      STUDIO_OUT_DIR: failingStudio.outDir,
                  },
                  // A reused server might point at a different Control Plane.
                  reuseExistingServer: false,
              },
          ]
        : undefined,
})
