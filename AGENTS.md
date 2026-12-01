# AGENTS.md

## Working in this repo

- Use Bun, not npm, pnpm, or yarn. Install from the root with `bun install`.
- Create a dedicated branch and pull request for each issue. Do not commit directly to `main`.
- `bun install` runs `effect-tsgo patch --typescript --oxlint` through `prepare`. Avoid `--ignore-scripts` when setting up the toolchain.
- Dependency versions are centralized in the root Bun catalogs. Svelte workspaces intentionally use `catalog:ts6`; do not silently align them with the root TypeScript 7 catalog.

## Ticket verification gate

- Before closing an implementation ticket or starting any ticket blocked by it, pass its acceptance tests at every affected public seam, `bun run test`, affected package `check` scripts, and `bun run lint`.
- Run any browser, integration, or preview suite not covered by those commands explicitly. Record the commands and results in the ticket or its closing comment.
- Never treat unrun or failing checks as passing. Dependent work remains blocked until the gate passes.
- New implementation tickets must include user-observable acceptance criteria and this verification gate.

## Commands

| Command                                              | Purpose                                                                                                                                 |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `bun run dev`                                        | Start Alchemy dev: the Control Plane Worker on port 3001, the `apps/web` Vite server on 5173 and the `apps/studio` Vite server on 5174. |
| `bun --filter @bradlove/web dev`                     | Run only the web app.                                                                                                                   |
| `bun --filter @bradlove/studio dev`                  | Run only the Studio app.                                                                                                                |
| `bun run build`                                      | Run every workspace build; currently this builds the web and Studio apps. Requires `CONTROL_PLANE_URL` for Studio.                      |
| `bun --filter @bradlove/web build`                   | Build only the web app.                                                                                                                 |
| `bun --filter @bradlove/studio build`                | Build only the Studio app. Requires `CONTROL_PLANE_URL`.                                                                                |
| `bun run lint`                                       | Run type-aware oxlint with the Effect TSGo preset.                                                                                      |
| `bun run fmt`                                        | Format with oxfmt, including import and Tailwind-class sorting.                                                                         |
| `bun run fmt:check`                                  | Check formatting without writing.                                                                                                       |
| `bun run test`                                       | Run Bun tests.                                                                                                                          |
| `bun test path/to/file.test.ts`                      | Run one test file.                                                                                                                      |
| `bun --filter @bradlove/studio test:local`           | Run the Studio browser tests in Chromium against a local Control Plane and Studio.                                                      |
| `bun --filter @bradlove/studio test:deployed`        | Smoke-test the deployed Studio in Chromium.                                                                                             |
| `bun --filter @bradlove/control-plane test:deployed` | Check the health response at the deployed API hostname.                                                                                 |

There is no root typecheck script. Run checks for affected packages:

```sh
bun --filter @bradlove/control-plane check
bun --filter @bradlove/web check
bun --filter @bradlove/studio check
bun --filter @bradlove/ui check
bun --filter @bradlove/motion check
```

`@bradlove/core` has no `check` script. Bun tests are the `*.test.ts` files in `apps/control-plane/tests` and `apps/studio/tests`; `*.browser.ts` files run only through Playwright. `bun run test` skips `apps/control-plane/tests/deployed.test.ts`; run it with the Control Plane `test:deployed` script. The deployed scripts target the `dev` stage by default; set `STUDIO_URL` or `CONTROL_PLANE_URL` to override them. `test:local` starts its own Alchemy dev stack, or reuses a running one outside CI. It also starts a second Studio on port 5175 against a fake failing Control Plane on port 3999; both ports must be free.

## Architecture

- `apps/web` is the portfolio SvelteKit/Cloudflare application. Routes and the global layout live under `src/routes`; app-specific components and data live under `src/lib`.
- `apps/studio` is the separate prototype Studio SvelteKit/Cloudflare application. Its Chromium tests are the `tests/*.browser.ts` files and run through Playwright, not Bun; local server ports are in `dev-servers.ts`. It reads Control Plane health server-side through a remote function, using the `CONTROL_PLANE_URL` environment variable. The variable falls back to the local Control Plane only in dev; builds fail without it.
- `apps/control-plane` is the Effect HTTP API, served by an Effect-native Cloudflare Worker.
- `packages/core` holds the shared Effect schemas, the Control Plane API contract and its generated client service, and the local Control Plane address.
- Packages under `packages/` are consumed directly from TypeScript/Svelte source through `workspace:*` and package export maps. Do not add `dist` imports or package build steps.
- Svelte runes mode is forced for project files in `apps/web/vite.config.ts` and `apps/studio/vite.config.ts`. Use Svelte 5 runes rather than legacy reactive statements.
- `apps/web/src/routes/+layout.ts` and `apps/studio/src/routes/+layout.ts` set `prerender = true`; new routes inherit this unless they override it.
- Tailwind 4 uses the Vite plugin and CSS-first imports/plugins in `src/routes/layout.css`, not a separate Tailwind config.
- Use the existing aliases: `#lib/*` inside `apps/web` and `#ui/*` inside `packages/ui`.
- Read `packages/motion/README.md` before changing motion behavior. CSS import order matters, and `M` intentionally supports only the tags in `packages/motion/src/types.ts`; use attachments for other elements.

## Infrastructure and deployment

- `alchemy.run.ts` is the stack entry point; resources belong in `infra/`. Extend the existing stack rather than creating an isolated one.
- `infra/web.ts` builds `apps/web`, deploys `.svelte-kit/cloudflare/worker/index.js`, and serves `.svelte-kit/cloudflare/client` as Worker assets. `infra/studio.ts` does the same for `apps/studio` through a separate Worker, and passes it the Control Plane URL.
- `infra/control-plane.ts` declares the Control Plane Worker from `apps/control-plane/src/worker.ts`. Keep its source maps disabled; they stall Cloudflare uploads.
- Import Cloudflare resources from `@alchemy.run/cloudflare`.
- Keep `NODE_ENV=development` in the Alchemy dev command: the Alchemy CLI otherwise passes `NODE_ENV=production` to Vite.
- Stage domains are resolved in `infra/dns.ts`: production uses `bradlove.dev`, dev uses `dev.bradlove.dev`, and other stages use `<stage>.dev.bradlove.dev`. Studio uses `getSubdomain("proto")` and the Control Plane uses `getSubdomain("api.proto")`. Use its helpers for subdomains instead of hardcoding preview-domain rules.
- Deploy only to the `dev` stage for issue verification until release. The dev stage must mirror the production infrastructure; do not deploy to production for testing.

## Style

- Use oxfmt, not Prettier: four-space indentation, no semicolons, sorted imports, and sorted Tailwind classes.
- The root TypeScript config enables strict checks including `noUncheckedIndexedAccess`. Effect language-service diagnostics are warnings; address them rather than disabling the plugin.

## Agent skills

### Issue tracker

Issues and specs are tracked in GitHub Issues for `bradlove182/bradlove`. See `docs/agents/issue-tracker.md`.

### Triage labels

Use the five default canonical triage labels. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: use the root `GLOSSARY.md` and `docs/adr/`. See `docs/agents/domain.md`.
