import type { ControlPlaneHealth } from "@bradlove/core/control-plane"
import { Effect } from "effect"

export type StudioHealthStatus = "checking" | "healthy" | "unavailable"

export interface StudioHealth {
    readonly status: StudioHealthStatus
}

export const checkingHealth: StudioHealth = { status: "checking" }
export const healthyHealth: StudioHealth = { status: "healthy" }
export const unavailableHealth: StudioHealth = { status: "unavailable" }

const healthCheckTimeoutMillis = 5_000

/** Bounds the browser's wait for Studio's server, which may never answer. */
export function withBrowserDeadline(check: PromiseLike<StudioHealth>) {
    return new Promise<StudioHealth>((resolve) => {
        const deadline = setTimeout(() => resolve(unavailableHealth), healthCheckTimeoutMillis)
        const settle = (health: StudioHealth) => {
            clearTimeout(deadline)
            resolve(health)
        }

        check.then(settle, () => settle(unavailableHealth))
    })
}

/** Bounds a health check and reduces its outcome to what Studio may show publicly. */
export const toStudioHealth = <E, R>(healthCheck: Effect.Effect<ControlPlaneHealth, E, R>) =>
    healthCheck.pipe(
        Effect.timeout(healthCheckTimeoutMillis),
        Effect.match({
            onFailure: () => unavailableHealth,
            onSuccess: () => healthyHealth,
        }),
    )
