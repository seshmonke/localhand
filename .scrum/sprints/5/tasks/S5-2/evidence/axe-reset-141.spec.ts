import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const user = { id: 7, phone: ["+7", "000", "000", "00", "00"].join("") };

async function stub(page: Page, kind: "invalid" | "outOfRange") {
  await page.route("**/api/auth/me", (route) => route.fulfill({ json: { user } }));
  await page.route(/\/api\/orders\/mine(\?|$)/, (route) =>
    kind === "invalid"
      ? route.fulfill({ status: 400, json: { error: "invalid_request" } })
      : route.fulfill({ json: { orders: [], total: 3, nextCursor: null } }),
  );
}

for (const kind of ["invalid", "outOfRange"] as const) {
  for (const width of [320, 1440] as const) {
    test(`${kind} axe ${width}`, async ({ page }) => {
      await stub(page, kind);
      await page.setViewportSize({ width, height: 900 });
      await page.goto(kind === "invalid" ? "/orders?cursor=broken" : "/orders?cursor=gone");
      await expect(page.getByRole("heading", { level: 1, name: "Мои заказы" })).toBeVisible();
      const result = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"])
        .analyze();
      console.log(`AXE_RESET ${JSON.stringify({ kind, width, violations: result.violations.map((v) => ({ id: v.id, impact: v.impact })) })}`);
      expect(result.violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
    });
  }
}
