# Brief: TEXT-105-H1 — H1 typography variant B

> **Context:** `status: active` · `updated: 2026-11-29` · `owner: scrum-worker` ·
> `sprint: — (post-sprint T0 UI)` · `task: TEXT-105-H1` ·
> `change: No spec change: typography` ·
> links: [copy memo](../../../reviews/105-hero-linebreak-copywriter.md) ·
> [design memo](../../../reviews/105-hero-linebreak-designer.md) ·
> [advice](../../../reviews/106-typographer-role-advice.md)

> **Contract freeze 2026-11-29 (Designer + scrum review #106).** AC ниже
> исторический; канон — [typography.md](../../../docs/design/typography.md)
> §1–§5 и [copywriting §9](../../../docs/design/copywriting.md). Шкала:
> 320 `clamp(2.125rem,10.5vw,2.25rem)` (34–36), 640 — 46, 768 — 56,
> 1024 — 48, 1280/1440 — 60; 640+ — 3 строки, 320 — 5. NBSP — 3 в
> `ru.ts`, `nowrap` на «Секонд-хенд» нет; 200 % text zoom — аварийный
> перенос по дефису/`overflow-wrap`. Колонка — `lg:col-span-8` (не
> `xl`), H1 — `text-pretty break-words`. PR #106, base `04a0e8d`.

## Objective

Убрать висячие «И»/«В» и сироту «БРЕНДЫ» в H1 витрины. Owner выбрал
**вариант B**: 3 строки на 1440 при 60 px, `xl:col-span-8`, NBSP.
Текст H1 не меняется.

## AC

- [ ] H1: `СЕКОНД-ХЕНД, ВИНТАЖ` / `И ЛОКАЛЬНЫЕ БРЕНДЫ` /
  `В ОДНОМ МЕСТЕ` на 1440; 5 строк на 320 без висячих.
- [ ] В `ru.ts` NBSP: `и\u00A0локальные`, `в\u00A0одном\u00A0месте`;
  «Секонд-хенд» не рвётся.
- [ ] CSS: убрать `text-balance`, `text-pretty`, `break-words`; контейнер
  `xl:col-span-8`; H1 `text-4xl sm:text-6xl` (60 px), ведущая 0.95;
  без `lg:text-7xl`.
- [ ] Line-box/screenshot тест: 320/1440, H1 без overflow, ожидаемое
  число строк (3 на 1440, 5 на 320), нет висячих 1–2-буквенных слов.
- [ ] Exact-тест `MarketplacePage.test.tsx` обновлён под NBSP (Testing
  Library не нормализует `\u00A0`; Playwright нормализует).
- [ ] `pnpm verify` 0; `check:i18n` 0; e2e 13; axe 88/0; bundle delta.
- [ ] Только H1/стили/тест/ru.ts значение; PBI/og/CTA/поведение не
  трогать.

## Evidence

- Screenshot 1440/320 + line-box вывод; RED старого теста/висячих до,
  GREEN после; verify/e2e/axe; bundle.
- report/handoff в `.scrum/tasks/TEXT-105-H1/`.
- PR <600; не мержить; push или SHA.
