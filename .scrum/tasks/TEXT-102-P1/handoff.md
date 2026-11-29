# Handoff: TEXT-102-P1 — seller CTA enabled

> **Context:** `status: done` · `updated: 2026-11-29` · `owner: scrum-worker` ·
> `sprint: — (post-sprint T1)` · `task: TEXT-102-P1` ·
> `change: No spec change: copy + CTA state` ·
> links: [brief](brief.md) · [report](report.md) · [evidence](evidence/) ·
> [PR #104](https://github.com/seshmonke/localhand/pull/104)

## Read-back для получателя

PR #104: code `257e092`, docs `56b0239`, review-fix commit поверх; PR
body обновлён (`Text:` и doc-change). CTA продавца включён и ведёт на
`/login`; после входа без `next` — `/admin`. `point3` не менялся,
решение — PBI-8/open, owner/legal. Ключи `ru.ts`, state/board/specs не
тронуты. Мержа не было.

## Сделано

- RED → GREEN тест в `MarketplacePage.test.tsx` (role link, href, без
  «Скоро»); no-op `not.toBeDisabled()` убран по ревью.
- `marketplace.sellers.cta` = «Стать продавцом»; `<Link>` с
  `buttonVariants(accent, lg)`, `w-full sm:w-auto`.
- AA-контраст CTA: `text-inverse` через `cn` (5.58:1 в light и dark).
- Ревью PR #104: `copy-decisions` (CTA `applied`, PBI-8 для `point3`),
  report/handoff на PR/CI, ссылки brief, whitespace evidence,
  [LCP-note](evidence/preview-lcp-note.md); PR body — `Text:` и
  doc-change.
- Evidence: verify 0, web 285/285, e2e 13/13, axe 88/0, check:i18n 0
  (baseline 0), size 28, bundle +0.01 kB, diff-check 0.

## Осталось

1. Повторное ревью PR #104 (scrum + Copywriter) после review-fix head.
2. CI `verify` на новом head; merge — не автору, после ревью.
3. Решение Designer (не блокер): чинить ли контраст `accent`-варианта
   в `packages/ui` глобально, если вариант начнут использовать ещё где-то.

## Грабли

- `cva` 0.7.1 не использует tailwind-merge: `className` в
  `buttonVariants({...})` не перекрывает `text-paper`. Нужен `cn`.
- `text-ink` в dark-теме = белый (`--color-ink` меняется), поэтому
  контраст снова падает; `text-inverse` = `#0a0a0a` в обеих темах.
- Axe не проверяет disabled-контролы: старый disabled CTA скрывал
  контрастный дефект; после включения `color-contrast` стал serious.
- Evidence-логи pnpm/vitest содержат trailing spaces и blank line EOF;
  перед коммитом чистить, иначе `git diff --check` красный.

## Проверки получателю

```bash
pnpm install --frozen-lockfile
pnpm --filter @localhand/shared build
pnpm --filter @localhand/i18n build
pnpm --filter @localhand/web exec vitest run src/pages/MarketplacePage.test.tsx
pnpm verify
pnpm check:i18n
git diff --check 03514b2
pnpm test:e2e   # нужен стенд: DB :5433, API :3000, web dev :5173
```

## Открытые треды

- PR #104: повторное ревью после review-fix head.
- Вопрос глобального `accent`-контраста — заметка для Designer,
  не блокер этого PR.
