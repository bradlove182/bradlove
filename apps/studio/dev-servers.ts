/** The Studio dev server. */
export const studioDevServer = { port: 5174 } as const

/** A second Studio dev server that the browser tests point at a deliberately failing Control Plane. */
export const failingStudio = {
    port: 5175,
    controlPlanePort: 3999,
    // SvelteKit writes static environment values to disk, so the two servers cannot share output.
    outDir: ".svelte-kit/failing",
} as const
