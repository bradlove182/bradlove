import { expect, test } from "bun:test"

import { ControlPlaneClient, ControlPlaneHealth } from "@bradlove/core/control-plane"
import { Effect, ManagedRuntime } from "effect"

async function runAgainst<A, E>(
    respond: () => Response,
    effect: Effect.Effect<A, E, ControlPlaneClient>,
) {
    const server = Bun.serve({ port: 0, fetch: respond })
    const runtime = ManagedRuntime.make(ControlPlaneClient.layer(server.url.origin))

    try {
        return await runtime.runPromise(effect)
    } finally {
        await runtime.dispose()
        await server.stop(true)
    }
}

const health = ControlPlaneClient.use((client) => client.health())

test("the control-plane client decodes a healthy response", async () => {
    const result = await runAgainst(
        () => Response.json({ service: "control-plane", status: "healthy" }),
        health,
    )

    expect(result).toEqual(new ControlPlaneHealth({ service: "control-plane", status: "healthy" }))
})

test("the control-plane client rejects an error response", async () => {
    const error = await runAgainst(
        () => Response.json({ error: "internal health detail" }, { status: 503 }),
        health.pipe(Effect.flip),
    )

    expect(error._tag).toBe("HttpClientError")
})

test("the control-plane client rejects a schema-invalid response", async () => {
    const error = await runAgainst(
        () => Response.json({ service: "control-plane", status: "degraded" }),
        health.pipe(Effect.flip),
    )

    expect(error._tag).toBe("SchemaError")
})
