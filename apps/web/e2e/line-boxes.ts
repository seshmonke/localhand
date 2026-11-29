/**
 * Deterministic line-box analysis for display headings.
 *
 * Playwright reads one `Range.getClientRects()` box per character, then this
 * module groups the boxes into visual lines by their top edge. No "looks
 * about right" screenshot judgement: the same rules run on 320 and 1440.
 */

import type { Page } from "@playwright/test";

export type HeroCharBox = {
  /** Character offset in the heading text, used to tell words from fragments. */
  index: number;
  char: string;
  top: number;
  bottom: number;
  left: number;
  right: number;
};

export type HeroLine = {
  text: string;
  startIndex: number;
  endIndex: number;
  top: number;
  bottom: number;
  left: number;
  right: number;
};

export type HeroLineRules = {
  /** Omit at 200 % text zoom: the reflowed line count is measured, not fixed. */
  expectedLines?: number;
  /** Content-box right edge of the heading's column. */
  containerRight: number;
  /** Left text edge of the heading. */
  containerLeft: number;
  /** At 200 % text zoom a hyphen break is allowed to avoid horizontal overflow. */
  allowBrokenHyphen?: boolean;
  /** Enforce the display widow rule on the last line (2 words or 50 %). */
  lastLine?: boolean;
  /** Heading measure for the widow ratio; defaults to the content box. */
  measureWidth?: number;
};

const LINE_TOLERANCE_PX = 2;
const EDGE_TOLERANCE_PX = 1;
const BROKEN_HYPHEN_END = /(?:^|\s)секонд-$/iu;
const BROKEN_HYPHEN_START = /^хенд\b/iu;

/**
 * A 1–2 letter token at the end of a line is a hanging word only when the next
 * line does not continue the same source word. At 200 % text zoom
 * `overflow-wrap` may split a word; those fragments are not hanging words.
 */
function endsWithHangingWord(
  line: HeroLine,
  previous: HeroLine | undefined,
  next: HeroLine | undefined,
): boolean {
  const text = line.text.trimEnd();
  const match = /([A-Za-zА-Яа-яЁё]{1,2})[.,!?:;]?$/u.exec(text);
  if (!match) {
    return false;
  }

  // The short token continues on the next line: a broken word, not a word.
  if (next && next.startIndex === line.endIndex + 1) {
    return false;
  }

  // A one/two-letter line that continues the previous line is a word tail.
  if (match.index === 0 && previous && line.startIndex === previous.endIndex + 1) {
    return false;
  }

  // A real hanging word starts a word: line start or after a space/NBSP.
  if (match.index === 0) {
    return true;
  }

  const before = text[match.index - 1];
  return before !== undefined && /[\s\u00A0]/u.test(before);
}

/** One `Range` box per rendered character, read in the browser. */
export async function readHeroCharBoxes(page: Page): Promise<HeroCharBox[]> {
  return page
    .locator("main h1")
    .first()
    .evaluate((element) => {
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      const boxes: Array<{
        index: number;
        char: string;
        top: number;
        bottom: number;
        left: number;
        right: number;
      }> = [];
      let node = walker.nextNode();
      let textIndex = 0;

      while (node) {
        if (node instanceof Text) {
          for (let offset = 0; offset < node.data.length; offset += 1) {
            const range = document.createRange();
            range.setStart(node, offset);
            range.setEnd(node, offset + 1);
            for (const rect of Array.from(range.getClientRects())) {
              boxes.push({
                index: textIndex + offset,
                char: node.data[offset] ?? "",
                top: rect.top,
                bottom: rect.bottom,
                left: rect.left,
                right: rect.right,
              });
            }
          }
          textIndex += node.data.length;
        }
        node = walker.nextNode();
      }

      return boxes;
    });
}

export function groupHeroLines(chars: HeroCharBox[]): HeroLine[] {
  const lines: Array<{ top: number; chars: HeroCharBox[] }> = [];

  for (const box of chars) {
    if (box.right - box.left === 0 && box.char.trim() === "") {
      continue;
    }

    const line = lines.find((candidate) => Math.abs(candidate.top - box.top) <= LINE_TOLERANCE_PX);
    if (line) {
      line.chars.push(box);
    } else {
      lines.push({ top: box.top, chars: [box] });
    }
  }

  return lines
    .sort((left, right) => left.top - right.top)
    .map((line) => {
      const chars = [...line.chars].sort((left, right) => left.left - right.left);
      return {
        text: chars.map((char) => char.char).join(""),
        startIndex: chars[0]?.index ?? 0,
        endIndex: chars.at(-1)?.index ?? 0,
        top: line.top,
        bottom: Math.max(...chars.map((char) => char.bottom)),
        left: Math.min(...chars.map((char) => char.left)),
        right: Math.max(...chars.map((char) => char.right)),
      };
    });
}

export function findHeroLineViolations(lines: HeroLine[], rules: HeroLineRules): string[] {
  const violations: string[] = [];

  if (typeof rules.expectedLines === "number" && lines.length !== rules.expectedLines) {
    violations.push(`expected ${rules.expectedLines} lines, measured ${lines.length}`);
  }

  for (const [index, line] of lines.entries()) {
    const text = line.text.trim();

    if (line.right > rules.containerRight + EDGE_TOLERANCE_PX) {
      violations.push(`line ${index + 1} overflows right: ${line.right} > ${rules.containerRight}`);
    }

    if (line.left < rules.containerLeft - EDGE_TOLERANCE_PX) {
      violations.push(`line ${index + 1} overflows left: ${line.left} < ${rules.containerLeft}`);
    }

    if (endsWithHangingWord(line, lines[index - 1], lines[index + 1])) {
      violations.push(`line ${index + 1} ends with a hanging word: "${text}"`);
    }

    if (!rules.allowBrokenHyphen && BROKEN_HYPHEN_END.test(text)) {
      violations.push(`line ${index + 1} breaks "Секонд-хенд" after the hyphen: "${text}"`);
    }

    if (!rules.allowBrokenHyphen && BROKEN_HYPHEN_START.test(text)) {
      violations.push(`line ${index + 1} breaks "Секонд-хенд" before "хенд": "${text}"`);
    }
  }

  if (rules.lastLine && lines.length > 0) {
    const last = lines.at(-1);
    if (last) {
      const words = last.text.trim().split(/\s+/u).filter(Boolean).length;
      const measure = rules.measureWidth ?? rules.containerRight - rules.containerLeft;
      const ratio = measure > 0 ? (last.right - last.left) / measure : 0;
      if (words < 2 || ratio < 0.5) {
        violations.push(
          `last line is a widow: ${words} word(s), ${Math.round(ratio * 100)} % of measure: "${last.text.trim()}"`,
        );
      }
    }
  }

  return violations;
}
