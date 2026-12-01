import { expect, test } from "bun:test"

import { ControlPlaneHealth } from "@bradlove/core/control-plane"
import { Effect, Fiber } from "effect"
import { TestClock } from "effect/testing"

import { healthyHealth, toStudioHealth, unavailableHealth } from "../src/lib/studio-health"

test("Studio reports healthy for a successful health check", async () => {
    const health = await Effect.runPromise(
        Effect.succeed(
            new ControlPlaneHealth({ service: "control-plane", status: "healthy" }),
        ).pipe(toStudioHealth),
    )

    expect(health).toStrictEqual(healthyHealth)
})

test("Studio reports only unavailable for a failed health check", async () => {
    const health = await Effect.runPromise(
        Effect.fail("internal health detail").pipe(toStudioHealth),
    )

    expect(health).toStrictEqual(unavailableHealth)
})

test("Studio reports unavailable once a health check stalls for five seconds", async () => {
    const result = await Effect.runPromise(
        Effect.gen(function* () {
            const fiber = yield* Effect.never.pipe(toStudioHealth, Effect.forkChild)

            yield* TestClock.adjust(4_999)
            const beforeDeadline = fiber.pollUnsafe()

            yield* TestClock.adjust(1)
            const atDeadline = yield* Fiber.join(fiber)

            return { beforeDeadline, atDeadline }
        }).pipe(Effect.provide(TestClock.layer())),
    )

    expect(result.beforeDeadline).toBeUndefined()
    expect(result.atDeadline).toStrictEqual(unavailableHealth)
})
