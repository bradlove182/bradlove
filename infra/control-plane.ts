import * as Cloudflare from "@alchemy.run/cloudflare"
import { controlPlaneDevServer } from "@bradlove/core/control-plane/dev"
import "alchemy/Phase"
import * as Effect from "effect/Effect"

import { controlPlaneWorker } from "../apps/control-plane/src/worker"
import { getSubdomain } from "./dns"

export default class ControlPlane extends Cloudflare.Worker<ControlPlane>()(
    "ControlPlane",
    Effect.gen(function* () {
        const props = {
            main: import.meta.url,
            dev: {
                ...controlPlaneDevServer,
                strictPort: true,
            },
            compatibility: {
                flags: ["nodejs_compat"],
            },
            build: {
                output: {
                    // The Effect runtime's source maps dwarf the executable and stall Cloudflare uploads.
                    sourcemap: false,
                },
            },
        }

        if (globalThis.__ALCHEMY_RUNTIME__) {
            return props
        }

        const domain = yield* getSubdomain("api.proto")
        return { ...props, domain }
    }),
    controlPlaneWorker,
) {}
