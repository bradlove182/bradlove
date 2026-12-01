import { dev } from "$app/env"
import { controlPlaneDevServer } from "@bradlove/core/control-plane/dev"
import { defineEnvVars } from "@sveltejs/kit/env"

const { host, port } = controlPlaneDevServer

export const variables = defineEnvVars({
    CONTROL_PLANE_URL: {
        static: true,
        description: "Base URL for the public Effect control plane.",
        schema: (value) => {
            const url = value || (dev ? `http://${host}:${port}` : undefined)

            if (!url || !URL.canParse(url)) {
                throw new Error("CONTROL_PLANE_URL must be the Control Plane URL outside dev")
            }

            return url
        },
    },
})
