import { expect, test } from "@playwright/test"

const basePath = (process.env.TEST_BASE_PATH || "").replace(/\/$/, "")
const appPath = (path: string) => `${basePath}${path}`

test("Arabic and English public pages load", async ({ page }) => {
  await page.goto(appPath("/ar"))
  await expect(page.locator("html")).toHaveAttribute("lang", "ar")
  await expect(page.locator("body")).toBeVisible()
  await page.goto(appPath("/en"))
  await expect(page.locator("html")).toHaveAttribute("lang", "en")
})

test("authentication and admin authorization are enforced", async ({ page }) => {
  await page.goto(appPath("/en/auth/login"))
  await expect(page.getByRole("button", { name: /continue with google/i })).toBeVisible()
  await page.goto(appPath("/en/admin"))
  await expect(page).toHaveURL(/\/en\/auth\/login/)
})

test("health, robots and sitemap endpoints respond", async ({ request }) => {
  const health = await request.get(appPath("/api/health"))
  expect(health.status()).toBe(200)
  expect((await request.get(appPath("/robots.txt"))).ok()).toBeTruthy()
  expect((await request.get(appPath("/sitemap.xml"))).ok()).toBeTruthy()
})

test("contact form rejects an incomplete message", async ({ page }) => {
  await page.goto(appPath("/en/contact"))
  await page.getByRole("button", { name: /send message/i }).click()
  await expect(page.locator("input:invalid").first()).toBeVisible()
})
