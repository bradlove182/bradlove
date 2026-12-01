import {
    ControlPlaneApi,
    ControlPlaneHealth,
    PublicHealthHeaders,
} from "@bradlove/core/control-plane"
import { Effect, Layer } from "effect"
import { HttpRouter, HttpServer, HttpServerResponse } from "effect/http"
import { HttpApiBuilder } from "effect/http-api"

export const SystemApiHandlers = HttpApiBuilder.group(ControlPlaneApi, "system", (handlers) =>
    handlers.handle("health", () =>
        Effect.succeed(
            new ControlPlaneHealth({
                service: "control-plane",
                status: "healthy",
            }),
        ),
    ),
)

export const PublicHealthHeadersLayer = Layer.succeed(PublicHealthHeaders, (httpEffect) =>
    httpEffect.pipe(Effect.map(HttpServerResponse.setHeader("cache-control", "no-store"))),
)

export const ControlPlaneApp = HttpApiBuilder.layer(ControlPlaneApi).pipe(
    Layer.provide(SystemApiHandlers),
    Layer.provide(PublicHealthHeadersLayer),
    Layer.provide(HttpServer.layerServices),
)

export const controlPlaneWorker = Effect.gen(function* () {
    return {
        fetch: yield* HttpRouter.toHttpEffect(ControlPlaneApp),
    }
})
