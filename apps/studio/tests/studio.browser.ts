import { expect, test } from "@playwright/test"

test("a visitor can open the Studio landing page", async ({ page }) => {
    const response = await page.goto("/")

    expect(response?.ok()).toBe(true)
    await expect(page).toHaveTitle("Studio | Bradley Love")
    await expect(page.getByRole("heading", { level: 1, name: "Studio" })).toBeVisible()
    await expect(page.getByText("Publish, review, and share immutable prototypes.")).toBeVisible()
})

test("a visitor can see that the control plane is healthy", async ({ page }) => {
    await page.goto("/")

    await expect(page.getByRole("status")).toHaveText("Control plane is healthy")
})

test("a visitor sees unavailable when the browser's health request stalls", async ({ page }) => {
    await page.route("**/*", (route) =>
        // Leaving a data request unanswered stands in for a network that stalls.
        route.request().resourceType() === "fetch" ? undefined : route.continue(),
    )
    await page.goto("/")

    await expect(page.getByRole("status")).toHaveText("Checking control plane health")
    await expect(page.getByRole("status")).toHaveText("Control plane is unavailable", {
        timeout: 10_000,
    })
    await page.unrouteAll({ behavior: "ignoreErrors" })
})

test("a visitor sees unavailable when the browser's health request fails", async ({ page }) => {
    await page.route("**/*", (route) =>
        route.request().resourceType() === "fetch" ? route.abort() : route.continue(),
    )
    await page.goto("/")

    await expect(page.getByRole("status")).toHaveText("Control plane is unavailable")
    await expect(page.getByText("Try again shortly.")).toBeVisible()
})
