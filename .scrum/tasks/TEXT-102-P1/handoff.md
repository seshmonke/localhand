# Handoff: TEXT-102-P1 — seller CTA enabled

> **Context:** `status: done` · `updated: 2026-11-29` · `owner: scrum-worker` ·
> `sprint: — (post-sprint T1)` · `task: TEXT-102-P1` ·
> `change: No spec change: copy + CTA state` ·
> links: [brief](brief.md) · [report](report.md) · [evidence](evidence/)

## Read-back для получателя

Ветка `task/TEXT-102-p1`, code+evidence commit `257e092` (+ docs-коммит
с этим файлом поверх). Push из сессии недоступен (permission denied),
ветка локальная — координатору нужен SHA/забор ветки. CTA продавца
включён и ведёт на `/login`; после входа без `next` — `/admin`. Ключи
`ru.ts`, state/board/specs, PBI/og/T0 не тронуты. Мержа не было.

## Сделано

- RED → GREEN тест в `MarketplacePage.test.tsx` (link, href, не
  disabled, без «Скоро»).
- `marketplace.sellers.cta` = «Стать продавцом»; `<Link>` с
  `buttonVariants(accent, lg)`, `w-full sm:w-auto`.
- AA-контраст CTA: `text-inverse` через `cn` (5.58:1 в light и dark).
- Evidence: verify 0, web 285/285, e2e 13/13, axe 88/0, check:i18n 0
  (baseline 0), size 29, bundle +0.01 kB.

## Осталось

1. Ревью PR не-автором (T1): AC, контраст, отсутствие лишних правок.
2. CI `verify` на PR; merge — не автору, после ревью.
3. Решение Designer (не блокер): чинить ли контраст `accent`-варианта
   в `packages/ui` глобально, если вариант начнут использовать ещё где-то.

## Грабли

- `cva` 0.7.1 не использует tailwind-merge: `className` в
  `buttonVariants({...})` не перекрывает `text-paper`. Нужен `cn`.
- `text-ink` в dark-теме = белый (`--color-ink` меняется), поэтому
  контраст снова падает; `text-inverse` = `#0a0a0a` в обеих темах.
- Axe не проверяет disabled-контролы: старый disabled CTA скрывал
  контрастный дефект; после включения `color-contrast` стал serious.

## Проверки получателю

```bash
pnpm install --frozen-lockfile
pnpm --filter @localhand/shared build
pnpm --filter @localhand/i18n build
pnpm --filter @localhand/web exec vitest run src/pages/MarketplacePage.test.tsx
pnpm verify
pnpm check:i18n
pnpm test:e2e   # нужен стенд: DB :5433, API :3000, web dev :5173
```

## Открытые треды

- Нет. Вопрос глобального `accent`-контраста — заметка для Designer,
  не блокер этого PR.
