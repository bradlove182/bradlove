import { expect, test } from "bun:test"

import { ControlPlaneClient, ControlPlaneHealth } from "@bradlove/core/control-plane"
import { Effect } from "effect"

const baseUrl = process.env.CONTROL_PLANE_URL ?? "https://api.proto.dev.bradlove.dev"

test.skipIf(process.env.CONTROL_PLANE_DEPLOYED !== "1")(
    "the deployed API hostname returns a schema-valid health response",
    async () => {
        const health = await Effect.runPromise(
            ControlPlaneClient.use((client) => client.health()).pipe(
                Effect.timeout("5 seconds"),
                Effect.provide(ControlPlaneClient.layer(baseUrl)),
            ),
        )

        expect(health).toEqual(
            new ControlPlaneHealth({
                service: "control-plane",
                status: "healthy",
            }),
        )
    },
)
