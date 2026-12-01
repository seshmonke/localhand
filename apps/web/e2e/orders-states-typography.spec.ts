import { expect, test, type Locator, type Page } from "@playwright/test";

/**
 * Typography gate for the two new order-list H2 states. The API is stubbed,
 * so no database or server is involved; measurements use one Range box per
 * character and the same line-grouping rules as `e2e/line-boxes.ts`.
 */

type HeadingLine = {
  text: string;
  left: number;
  right: number;
  top: number;
};

const SERVICE_WORD =
  /(?:^|\s)(и|в|к|с|у|о|а|не|ни|же|ли|бы|на|за|по|из|от|до|во|со|над|под|при|без|для|про)$/iu;
const HEADINGS = {
  invalid: "Ссылка на\u00A0страницу повреждена",
  outOfRange: "Страница не\u00A0существует",
} as const;
const user = { id: 7, phone: ["+7", "000", "000", "00", "00"].join("") };

async function stubOrders(page: Page, kind: keyof typeof HEADINGS): Promise<void> {
  await page.route("**/api/auth/me", (route) => route.fulfill({ json: { user } }));
  await page.route(/\/api\/orders\/mine(\?|$)/, (route) => {
    if (kind === "invalid") {
      return route.fulfill({ status: 400, json: { error: "invalid_request" } });
    }
    return route.fulfill({ json: { orders: [], total: 3, nextCursor: null } });
  });
}

async function readHeadingLines(heading: Locator): Promise<HeadingLine[]> {
  return heading.evaluate((element) => {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const boxes: Array<{ char: string; top: number; left: number; right: number }> = [];
    let node = walker.nextNode();
    while (node) {
      if (node instanceof Text) {
        for (let offset = 0; offset < node.data.length; offset += 1) {
          const range = document.createRange();
          range.setStart(node, offset);
          range.setEnd(node, offset + 1);
          for (const rect of Array.from(range.getClientRects())) {
            boxes.push({
              char: node.data[offset] ?? "",
              top: rect.top,
              left: rect.left,
              right: rect.right,
            });
          }
        }
      }
      node = walker.nextNode();
    }
    const lines: Array<{
      top: number;
      chars: Array<{ char: string; top: number; left: number; right: number }>;
    }> = [];
    for (const box of boxes) {
      if (box.right - box.left === 0 && box.char.trim() === "") continue;
      const line = lines.find((candidate) => Math.abs(candidate.top - box.top) <= 2);
      if (line) line.chars.push(box);
      else lines.push({ top: box.top, chars: [box] });
    }
    return lines
      .sort((left, right) => left.top - right.top)
      .map((line) => {
        const chars = [...line.chars].sort((left, right) => left.left - right.left);
        return {
          text: chars.map((char) => char.char).join(""),
          left: Math.min(...chars.map((char) => char.left)),
          right: Math.max(...chars.map((char) => char.right)),
          top: line.top,
        };
      });
  });
}

async function scan(
  page: Page,
  label: string,
  headingName: string,
  screenshotRoot: string,
  options: { zoom: "base" | "text" | "page"; width: number },
): Promise<void> {
  const heading = page.getByRole("heading", { level: 2, name: headingName });
  await expect(heading).toBeVisible();
  const box = await heading.boundingBox();
  if (!box) throw new Error(`${label}: heading has no box`);

  const lines = await readHeadingLines(heading);
  const violations: string[] = [];
  const exceptions: string[] = [];
  for (const [index, line] of lines.entries()) {
    if (line.right > box.x + box.width + 1) {
      violations.push(`line ${index + 1} overflows right: ${line.right} > ${box.x + box.width}`);
    }
    if (line.left < box.x - 1) {
      violations.push(`line ${index + 1} overflows left: ${line.left} < ${box.x}`);
    }
    if (SERVICE_WORD.test(line.text.trimEnd())) {
      if (options.zoom === "text") {
        exceptions.push(`line ${index + 1} is a broken-word fragment: "${line.text}"`);
      } else {
        violations.push(`line ${index + 1} ends with a service word: "${line.text}"`);
      }
    }
  }
  if (lines.length > 1) {
    const last = lines.at(-1)!;
    const tokens = last.text.trim().split(/\s+/u).filter(Boolean);
    const words = tokens.length;
    const lastWord = tokens.at(-1) ?? "";
    const ratio = (last.right - last.left) / box.width;
    if (words < 2 || ratio < 0.5) {
      const shortHeadingException =
        ratio >= 0.5 && lastWord.length > 3 && (options.zoom === "base" || options.zoom === "page");
      const zoomException =
        options.zoom === "text" || (options.zoom === "page" && lastWord.length > 3);
      if (shortHeadingException || zoomException) {
        exceptions.push(
          `short-heading single final word: "${last.text}" ratio=${ratio.toFixed(2)}`,
        );
      } else {
        violations.push(
          `last line is a widow: "${last.text}" words=${words} ratio=${ratio.toFixed(2)}`,
        );
      }
    }
  }
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  if (overflow) {
    if (options.zoom === "text" && options.width === 320) {
      exceptions.push("PBI-10 page reflow exception at 320@200%");
    } else {
      violations.push("horizontal page overflow");
    }
  }

  await page.screenshot({
    path: `${screenshotRoot}/${label}.png`,
    fullPage: true,
    animations: "disabled",
  });
  console.log(
    `TYPO_SCAN ${JSON.stringify({
      label,
      heading: headingName,
      lines: lines.map((line) => ({
        text: line.text,
        width: Math.round(line.right - line.left),
      })),
      boxWidth: Math.round(box.width),
      exceptions,
      violations,
    })}`,
  );
  expect(violations, label).toEqual([]);
}

const widths = [320, 768, 1024, 1440] as const;
const themes = ["light", "dark"] as const;

for (const kind of Object.keys(HEADINGS) as Array<keyof typeof HEADINGS>) {
  for (const width of widths) {
    for (const theme of themes) {
      test(`${kind} ${width} ${theme}`, async ({ page }, testInfo) => {
        const root = testInfo.outputPath("screens");
        await stubOrders(page, kind);
        await page.setViewportSize({ width, height: 900 });
        await page.emulateMedia({ colorScheme: theme });
        await page.goto(kind === "invalid" ? "/orders?cursor=broken" : "/orders?cursor=gone");
        await scan(page, `${kind}-${width}-${theme}`, HEADINGS[kind], root, {
          zoom: "base",
          width,
        });
      });

      test(`${kind} ${width} ${theme} text-zoom-200`, async ({ page }, testInfo) => {
        const root = testInfo.outputPath("screens");
        await stubOrders(page, kind);
        await page.setViewportSize({ width, height: 900 });
        await page.emulateMedia({ colorScheme: theme });
        await page.goto(kind === "invalid" ? "/orders?cursor=broken" : "/orders?cursor=gone");
        await page.evaluate(() => {
          document.documentElement.style.fontSize = "200%";
        });
        await scan(page, `${kind}-${width}-${theme}-text-zoom-200`, HEADINGS[kind], root, {
          zoom: "text",
          width,
        });
      });
    }
  }
}

for (const kind of Object.keys(HEADINGS) as Array<keyof typeof HEADINGS>) {
  for (const [width, height, theme] of [
    [720, 900, "light"],
    [720, 900, "dark"],
    [640, 900, "light"],
    [640, 900, "dark"],
  ] as const) {
    test(`${kind} page-zoom-200 ${width} ${theme}`, async ({ page }, testInfo) => {
      const root = testInfo.outputPath("screens");
      await stubOrders(page, kind);
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ colorScheme: theme });
      await page.goto(kind === "invalid" ? "/orders?cursor=broken" : "/orders?cursor=gone");
      await scan(page, `${kind}-page-zoom-200-${width}-${theme}`, HEADINGS[kind], root, {
        zoom: "page",
        width,
      });
    });
  }
}
