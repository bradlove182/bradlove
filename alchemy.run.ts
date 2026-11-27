import * as Cloudflare from "@alchemy.run/cloudflare"
import * as Alchemy from "alchemy"
import * as Effect from "effect/Effect"

import ControlPlane from "./infra/control-plane"
import { studio } from "./infra/studio"
import { web } from "./infra/web"

export default Alchemy.Stack(
    "Bradlove",
    {
        providers: Cloudflare.providers(),
        state: Cloudflare.state(),
    },
    Effect.gen(function* () {
        const website = yield* web
        const controlPlaneApi = yield* ControlPlane
        const studioSite = yield* studio

        return {
            website: website.url,
            controlPlane: controlPlaneApi.url,
            studio: studioSite.url,
        }
    }),
)
