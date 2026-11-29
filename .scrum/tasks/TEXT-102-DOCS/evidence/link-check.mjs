import { readFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";

const files = [
  "docs/design/copywriting.md",
  "docs/design/copy-decisions.md",
  "docs/design/content.md",
  "docs/design/README.md",
  "AGENTS.md",
  "docs/tasks/text-review.md",
  ".scrum/tasks/TEXT-102-DOCS/report.md",
  ".scrum/tasks/TEXT-102-DOCS/handoff.md",
  ".scrum/tasks/TEXT-102-DOCS/brief.md",
  ".scrum/reviews/102-editorial-system.md",
  ".scrum/reviews/102-full-copy-audit.md",
];

const slug = (value) =>
  value
    .toLowerCase()
    .replace(/[`*_~]/g, "")
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .trim()
    .replace(/\s+/g, "-");

let bad = 0;
let checked = 0;

for (const file of files) {
  const text = readFileSync(file, "utf8");
  const re = /\[([^\]]*)\]\(([^)\s]+)\)/g;
  let match;
  while ((match = re.exec(text))) {
    const href = match[2];
    if (/^(https?:|mailto:)/.test(href)) continue;
    checked++;
    const [path, anchor] = href.split("#");
    const target = path ? resolve(dirname(file), path) : resolve(file);
    if (!existsSync(target)) {
      console.log(`MISSING ${file} -> ${href}`);
      bad++;
      continue;
    }
    if (anchor) {
      const headings = readFileSync(target, "utf8")
        .split("\n")
        .filter((line) => /^#{1,6} /.test(line))
        .map((line) => slug(line.replace(/^#{1,6} /, "")));
      if (!headings.includes(anchor)) {
        console.log(`BAD ANCHOR ${file} -> ${href}`);
        bad++;
      }
    }
  }
}

console.log(bad ? `FAIL: ${bad}` : `OK: ${checked} relative links`);
process.exit(bad ? 1 : 0);
