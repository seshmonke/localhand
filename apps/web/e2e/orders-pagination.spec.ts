import AxeBuilder from "@axe-core/playwright";
import { expect, request, test, type Page } from "@playwright/test";
import { BASE_URL, seedBrowserSession } from "./helpers.js";
import {
  createPaginationFixtures,
  detailLinks,
  expectRenderedOrders,
  LIST_LABEL,
  PAGE_SIZE,
  ROLES,
  type OrderRole,
  type PaginationFixture,
} from "./orders-pagination-helpers.js";

const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"];
const STATUS = '[aria-live="polite"]';

let fixtures: Record<OrderRole, PaginationFixture>;

test.beforeAll(async () => {
  const api = await request.newContext({ baseURL: BASE_URL });
  try {
    fixtures = await createPaginationFixtures(api);
  } finally {
    await api.dispose();
  }
});

for (const role of ["buyer", "seller"] as const) {
  const { list, api } = ROLES[role];

  test(`${role}: first, next, card back, previous and fresh deep link`, async ({
    browser,
    context,
    page,
  }) => {
    const fixture = fixtures[role];
    const first = fixture.ids.slice(0, PAGE_SIZE);
    const second = fixture.ids.slice(PAGE_SIZE);
    await seedBrowserSession(context, fixture.session, null);
    await page.goto(`${list}?from=e2e&limit=1`);
    const nav = page.getByRole("navigation", { name: LIST_LABEL });
    const next = nav.getByRole("button", { name: "Следующая страница" });
    const prev = nav.getByRole("button", { name: "Предыдущая страница" });
    await expect(page.getByRole("link", { name: ROLES[role].detail }).first()).toBeVisible();
    await expect(nav).toBeVisible();
    await expect(prev).toBeDisabled();
    await expectRenderedOrders(page, role, first);

    // Tab from the last link in the list, through the actual tab order.
    await detailLinks(page, role).last().focus();
    await page.keyboard.press("Tab");
    await expect(next).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(`${list}?from=e2e&cursor=${fixture.nextCursor}`);
    await expectRenderedOrders(page, role, second);
    await expect(page.getByRole("region", { name: LIST_LABEL })).toBeFocused();
    await expect(page.locator(STATUS).filter({ hasText: /^Загружено 5 заказов$/ })).toHaveCount(1);
    await expect(next).toBeDisabled();

    const detailUrl = `${list}/${second[0]}`;
    const detailResponse = page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname ===
        `${role === "buyer" ? "/api/orders" : api}/${second[0]}`,
    );
    await detailLinks(page, role).first().click();
    await expect(page).toHaveURL(detailUrl);
    expect((await detailResponse).status()).toBe(200);
    await page.getByRole("link", { name: "К заказам", exact: true }).click();
    await expect(page).toHaveURL((url) => {
      return url.pathname === list && url.searchParams.get("cursor") === fixture.nextCursor;
    });
    await expectRenderedOrders(page, role, second);

    await detailLinks(page, role).last().focus();
    await page.keyboard.press("Tab");
    await expect(prev).toBeFocused();
    await page.keyboard.press("Space");
    await expect(page).toHaveURL((url) => url.pathname === list && !url.searchParams.has("cursor"));
    await expectRenderedOrders(page, role, first);
    await expect(page.getByRole("region", { name: LIST_LABEL })).toBeFocused();
    await expect(page.locator(STATUS).filter({ hasText: /^Загружено 20 заказов$/ })).toHaveCount(1);

    const fresh = await browser.newContext({ baseURL: BASE_URL });
    try {
      await seedBrowserSession(fresh, fixture.session, null);
      const deepLink = await fresh.newPage();
      await deepLink.goto(`${list}?cursor=${fixture.earlyCursor}`);
      await expectRenderedOrders(deepLink, role, fixture.ids.slice(1, PAGE_SIZE + 1));
      const deepNav = deepLink.getByRole("navigation", { name: LIST_LABEL });
      await expect(deepNav.getByRole("button", { name: "Предыдущая страница" })).toBeDisabled();
      await expect(deepNav.getByRole("button", { name: "Следующая страница" })).toBeEnabled();
    } finally {
      await fresh.close();
    }
  });

  test(`${role}: empty scope has no pagination`, async ({ context, page }) => {
    await seedBrowserSession(context, fixtures[role].emptySession, null);
    await page.goto(list);
    await expect(page.getByRole("heading", { name: "Заказов пока нет" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: LIST_LABEL })).toHaveCount(0);
    await expect(page.getByRole("region", { name: LIST_LABEL })).toHaveCount(0);
  });

  test(`${role}: retry sends the identical cursor URL to the real API`, async ({
    context,
    page,
  }) => {
    const fixture = fixtures[role];
    await seedBrowserSession(context, fixture.session, null);
    const requests: string[] = [];
    // Only the first list GET is replaced; auth/shop and the retry are real.
    await page.route(
      (url) => url.pathname === api,
      async (route) => {
        requests.push(route.request().url());
        if (requests.length === 1) {
          expect(route.request().method()).toBe("GET");
          await route.fulfill({ status: 500, json: { error: "internal_error" } });
        } else {
          await route.continue();
        }
      },
    );
    const url = `${list}?cursor=${fixture.nextCursor}&from=e2e`;
    await page.goto(url);
    await expect(page.getByRole("heading", { name: "Заказы не загрузились" })).toBeVisible();
    await expect(page).toHaveURL(url);
    expect(requests).toHaveLength(1);
    const recovered = page.waitForResponse(
      (response) => new URL(response.url()).pathname === api && response.status() === 200,
    );
    await page.getByRole("button", { name: "Повторить" }).click();
    await recovered;
    await expectRenderedOrders(page, role, fixture.ids.slice(PAGE_SIZE));
    await expect(page).toHaveURL(url);
    expect(requests).toEqual([requests[0], requests[0]]);
    const query = new URL(requests[0]!).searchParams;
    expect(query.get("cursor")).toBe(fixture.nextCursor);
    expect(query.get("limit")).toBe(String(PAGE_SIZE));
  });

  for (const width of [320, 1440]) {
    test(`${role}: axe and no horizontal overflow at ${width}px`, async ({
      context,
      page,
    }, testInfo) => {
      const fixture = fixtures[role];
      await seedBrowserSession(context, fixture.session, null);
      await page.setViewportSize({ width, height: 900 });
      await page.goto(list);
      await expectRenderedOrders(page, role, fixture.ids.slice(0, PAGE_SIZE));
      const nav = page.getByRole("navigation", { name: LIST_LABEL });
      await expect(nav).toBeVisible();
      const first = await scan(page);
      await nav.getByRole("button", { name: "Следующая страница" }).click();
      await expectRenderedOrders(page, role, fixture.ids.slice(PAGE_SIZE));
      await expect(nav).toBeVisible();
      const second = await scan(page);

      await testInfo.attach("axe-orders-pagination.json", {
        body: JSON.stringify({ role, width, tags: AXE_TAGS, first, second }, null, 2),
        contentType: "application/json",
      });
      for (const [name, result] of Object.entries({ first, second })) {
        expect
          .soft(
            result.violations.filter(({ impact }) => impact === "serious" || impact === "critical"),
            `${name} page`,
          )
          .toEqual([]);
        expect
          .soft(result.scrollWidth, `${name} page horizontal overflow`)
          .toBeLessThanOrEqual(result.clientWidth);
      }
    });
  }
}

async function scan(page: Page) {
  const { violations, testEngine } = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  const dimensions = await page.evaluate(() => ({
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  return {
    ...dimensions,
    engine: testEngine,
    violations: violations.map(({ id, impact, nodes }) => ({
      id,
      impact,
      targets: nodes.map(({ target }) => target),
    })),
  };
}
