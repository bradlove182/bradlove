import { createServer, type Server } from "node:http"

import { expect, test, type Page } from "@playwright/test"

import { failingStudio } from "../dev-servers"

const internalDetail = "postgres://admin:secret@internal-database:5432/control-plane"
const studioURL = `http://localhost:${failingStudio.port}`

test.describe("when the control plane fails", () => {
    test.skip(process.env.STUDIO_LOCAL !== "1", "Needs the local failing Studio server")

    let controlPlane: Server
    let behaviour: "error" | "stall"
    let healthChecks = 0

    test.beforeAll(async () => {
        controlPlane = createServer((_request, response) => {
            healthChecks += 1

            if (behaviour === "error") {
                response.writeHead(503, { "content-type": "application/json" })
                response.end(JSON.stringify({ error: internalDetail }))
            }
        })
        await new Promise<void>((resolve) => {
            controlPlane.listen(failingStudio.controlPlanePort, "127.0.0.1", resolve)
        })
    })

    test.afterAll(async () => {
        controlPlane.closeAllConnections()
        await new Promise((resolve) => controlPlane.close(resolve))
    })

    test.beforeEach(() => {
        healthChecks = 0
    })

    /** Opens Studio and returns what its server sent the browser about control-plane health. */
    async function openStudio(page: Page) {
        const reply = page.waitForResponse(
            (response) => response.request().resourceType() === "fetch",
            { timeout: 15_000 },
        )
        await page.goto(studioURL)

        return reply
    }

    for (const [failure, mode] of [
        ["returns an error", "error"],
        ["stops responding", "stall"],
    ] as const) {
        test(`a visitor sees only a generic status when it ${failure}`, async ({ page }) => {
            behaviour = mode

            const reply = await openStudio(page)
            const payload = await reply.text()

            expect(healthChecks).toBeGreaterThan(0)
            expect(reply.ok()).toBe(true)
            expect(payload).toContain("unavailable")
            expect(payload).not.toContain(internalDetail)
            await expect(page.getByRole("status")).toHaveText("Control plane is unavailable")
            await expect(page.getByText("Try again shortly.")).toBeVisible()
            await expect(page.locator("body")).not.toContainText(internalDetail)
        })
    }
})
