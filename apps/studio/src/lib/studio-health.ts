import type { ControlPlaneHealth } from "@bradlove/core/control-plane"
import { Effect } from "effect"

export type StudioHealthStatus = "checking" | "healthy" | "unavailable"

export interface StudioHealth {
    readonly status: StudioHealthStatus
}

export const checkingHealth: StudioHealth = { status: "checking" }
export const healthyHealth: StudioHealth = { status: "healthy" }
export const unavailableHealth: StudioHealth = { status: "unavailable" }

/** Bounds a health check and reduces its outcome to what Studio may show publicly. */
export const toStudioHealth = <E, R>(healthCheck: Effect.Effect<ControlPlaneHealth, E, R>) =>
    healthCheck.pipe(
        Effect.timeout("5 seconds"),
        Effect.match({
            onFailure: () => unavailableHealth,
            onSuccess: () => healthyHealth,
        }),
    )
