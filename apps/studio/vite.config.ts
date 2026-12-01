import adapter from "@sveltejs/adapter-cloudflare"
import { sveltekit } from "@sveltejs/kit/vite"
import { defineConfig } from "vite"

import { studioDevServer } from "./dev-servers.ts"

// Set only when the browser tests start a second dev server, which needs its own output and cache.
const outDir = process.env.STUDIO_OUT_DIR

export default defineConfig({
    cacheDir: outDir ? `${outDir}/vite` : undefined,
    server: {
        port: studioDevServer.port,
        strictPort: true,
    },
    plugins: [
        sveltekit({
            outDir,
            experimental: {
                remoteFunctions: true,
            },
            compilerOptions: {
                experimental: {
                    async: true,
                },
                // Force runes mode for the project, except for libraries. Can be removed in svelte 6.
                runes: ({ filename }) =>
                    filename.split(/[/\\]/).includes("node_modules") ? undefined : true,
            },
            adapter: adapter(),
        }),
    ],
})
