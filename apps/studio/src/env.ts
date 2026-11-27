import { controlPlaneDevServer } from "@bradlove/core/control-plane/dev"
import { defineEnvVars } from "@sveltejs/kit/env"

const { host, port } = controlPlaneDevServer

export const variables = defineEnvVars({
    CONTROL_PLANE_URL: {
        static: true,
        description: "Base URL for the public Effect control plane.",
        schema: (value) => value ?? `http://${host}:${port}`,
    },
})
