import { expect, test } from "bun:test"

import { ControlPlaneClient } from "@bradlove/core/control-plane"
import { Effect, Fiber, ManagedRuntime } from "effect"
import { TestClock } from "effect/testing"

import { healthyHealth, toStudioHealth, unavailableHealth } from "../src/lib/studio-health"

const checkStudioHealth = ControlPlaneClient.use((client) => client.health()).pipe(toStudioHealth)

async function runAgainst<A, E>(
    respond: () => Response | Promise<Response>,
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

test("Studio reports only unavailable when the control plane returns an error", async () => {
    const health = await runAgainst(
        () => Response.json({ error: "internal health detail" }, { status: 503 }),
        checkStudioHealth,
    )

    expect(health).toStrictEqual(unavailableHealth)
})

test("Studio reports unavailable for a schema-invalid response", async () => {
    const health = await runAgainst(
        () => Response.json({ service: "control-plane", status: "degraded" }),
        checkStudioHealth,
    )

    expect(health).toStrictEqual(unavailableHealth)
})

test("Studio reports unavailable once a health check stalls for five seconds", async () => {
    const result = await runAgainst(
        () => new Promise<Response>(() => {}),
        Effect.gen(function* () {
            const fiber = yield* checkStudioHealth.pipe(Effect.forkChild)

            yield* TestClock.adjust(4_999)
            const beforeDeadline = fiber.pollUnsafe()

            yield* TestClock.adjust(1)
            const atDeadline = yield* Fiber.join(fiber).pipe(
                Effect.race(TestClock.withLive(Effect.sleep(100)).pipe(Effect.as(null))),
            )
            yield* Fiber.interrupt(fiber)

            return { beforeDeadline, atDeadline }
        }).pipe(Effect.provide(TestClock.layer())),
    )

    expect(result.beforeDeadline).toBeUndefined()
    expect(result.atDeadline).toStrictEqual(unavailableHealth)
})

test("Studio reports healthy for a healthy response before the deadline", async () => {
    const health = await runAgainst(
        () => Response.json({ service: "control-plane", status: "healthy" }),
        checkStudioHealth,
    )

    expect(health).toStrictEqual(healthyHealth)
})
