import { CONTROL_PLANE_URL } from "$app/env/private"
import { query } from "$app/server"
import { ControlPlaneClient } from "@bradlove/core/control-plane"
import { ManagedRuntime } from "effect"

import { toStudioHealth } from "./studio-health"

const controlPlaneRuntime = ManagedRuntime.make(ControlPlaneClient.layer(CONTROL_PLANE_URL))

export const getControlPlaneHealth = query(() =>
    controlPlaneRuntime.runPromise(
        ControlPlaneClient.use((client) => client.health()).pipe(toStudioHealth),
    ),
)
