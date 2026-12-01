# bradlove

Source for [bradlove.dev](https://bradlove.dev), the portfolio of Bradley Love, a creative web developer in Cape Town.

A Bun workspace monorepo: SvelteKit sites and an Effect API deployed to Cloudflare Workers with [Alchemy](https://alchemy.run), plus shared packages.

## Structure

```
apps/
  web/            Portfolio SvelteKit site (Svelte 5, Tailwind CSS 4)
  studio/         Prototype Studio SvelteKit app and browser tests
  control-plane/  Effect HTTP API for Studio
packages/
  ui/             Shared components, theme and icons (shadcn-svelte, bits-ui)
  motion/         Scroll-triggered animations (M components, presets, MotionProvider)
  core/           Shared Effect schemas, Control Plane API contract and client
infra/            Alchemy resources: Cloudflare Workers, domains and stages
alchemy.run.ts    Alchemy stack entry point
```

Packages are consumed from source through `workspace:*`; there is no build step. See [`packages/motion/README.md`](packages/motion/README.md) for how to use the motion package.

## Stack

- [SvelteKit](https://svelte.dev/docs/kit) with Svelte 5 runes
- [Tailwind CSS 4](https://tailwindcss.com) and [tw-animate-css](https://github.com/Wombosvideo/tw-animate-css)
- [shadcn-svelte](https://shadcn-svelte.com) and [bits-ui](https://bits-ui.com)
- [Effect](https://effect.website) for schemas, the HTTP API and its client, and infrastructure code
- [Alchemy](https://alchemy.run) with Cloudflare Workers for infrastructure and deploys
- [Bun](https://bun.sh) for the package manager, workspaces and runtime
- [oxlint](https://oxc.rs/docs/guide/usage/linter) and [oxfmt](https://oxc.rs/docs/guide/usage/formatter) for linting and formatting

## Getting started

Requires [Bun](https://bun.sh).

```sh
bun install
bun run dev
```

`bun run dev` starts the Alchemy dev stack, which runs the Control Plane Worker on port 3001, `apps/web` on port 5173 and `apps/studio` on port 5174. To run only one app:

```sh
bun --filter @bradlove/web dev
bun --filter @bradlove/studio dev
```

Run on its own, the Studio dev server expects the Control Plane at `http://127.0.0.1:3001` unless `CONTROL_PLANE_URL` is set, and shows it as unavailable if nothing answers. Building Studio, including with `bun run build`, requires the variable:

```sh
CONTROL_PLANE_URL=https://api.proto.dev.bradlove.dev bun run build
```

## Scripts

Run from the repo root:

| Script                                               | Description                                        |
| ---------------------------------------------------- | -------------------------------------------------- |
| `bun run dev`                                        | Start the Alchemy dev stack                        |
| `bun run build`                                      | Build every workspace that has a build script      |
| `bun run lint`                                       | Lint with oxlint (`lint:fix` to apply fixes)       |
| `bun run fmt`                                        | Format with oxfmt (`fmt:check` to verify only)     |
| `bun run test`                                       | Run tests with Bun                                 |
| `bun --filter @bradlove/studio test:local`           | Run the Studio browser tests against a local stack |
| `bun --filter @bradlove/studio test:deployed`        | Smoke-test the deployed Studio in Chromium         |
| `bun --filter @bradlove/control-plane test:deployed` | Check the deployed Control Plane health            |

Type check a workspace with `bun run check` inside `apps/web`, `apps/studio`, `apps/control-plane`, `packages/ui` or `packages/motion`.

## Deployment

Use a dedicated branch and pull request for each issue; do not commit directly to `main`. Issue verification deploys only to the `dev` stage until release. The dev stage mirrors the production infrastructure.

The stack in `alchemy.run.ts` builds `apps/web` and `apps/studio` with the Cloudflare adapter, and deploys them and the Control Plane as three separate Cloudflare Workers. Their domains depend on the stage:

| Stage        | Portfolio domain           | Studio domain                    | Control Plane domain                 |
| ------------ | -------------------------- | -------------------------------- | ------------------------------------ |
| `production` | `bradlove.dev`             | `proto.bradlove.dev`             | `api.proto.bradlove.dev`             |
| `dev`        | `dev.bradlove.dev`         | `proto.dev.bradlove.dev`         | `api.proto.dev.bradlove.dev`         |
| other        | `<stage>.dev.bradlove.dev` | `proto-<stage>.dev.bradlove.dev` | `api.proto-<stage>.dev.bradlove.dev` |

After installing Chromium with `bunx playwright install chromium`, run the Studio browser tests against a local stack with `bun --filter @bradlove/studio test:local`, or smoke-test the deployed Studio with:

```sh
bun --filter @bradlove/studio test:deployed
```

The smoke test targets `https://proto.dev.bradlove.dev` by default. Set `STUDIO_URL` to test another deployed stage. Check that stage's API hostname with:

```sh
bun --filter @bradlove/control-plane test:deployed
```

It targets `https://api.proto.dev.bradlove.dev` unless `CONTROL_PLANE_URL` is set. Production deployment is reserved for release.

## License

The code in this repository is [MIT licensed](LICENSE). The logo, written content and images are © Bradley Love and may not be reused without permission.
