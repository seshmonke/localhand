# Handoff: Task S5-1a-c5 — C5 UI statuses, payment cards, 429 и duplicate key

> **Context:** `status: done` ·
> `updated: 2026-12-18` · `owner: scrum-worker` · `sprint: 5` ·
> `task: S5-1a-c5` · `change: 08-order-lifecycle` ·
> `branch: task/S5-1a-c5-closeout` · `base: origin/main 7ba2028` ·
> links: [brief](brief.md) · [report](report.md) · [evidence](evidence/)

## Read-back (до первой правки)

- **Понял:** закрываю пункт C5 change `08-order-lifecycle` в границах
  S5-1a-c5: buyer `/orders/:id` и seller `/admin/orders/:id` показывают
  `payment.read.rateLimited` с retry при 429 на чтение оплаты, для не-429
  остаются существующие тексты (`order.payment.readError` /
  `payment.read.error`); buyer-страница не даёт React duplicate-key
  warning на manual shipped заказе; остальные требования C5 аудирую по
  существующим тестам с таблицей file:line; TDD RED→GREEN→REFACTOR;
  evidence/report/handoff; без commit/push/PR/merge.
- **Делаю:** AC-1 — 429/retry и non-429 в `OrderPage.tsx` +
  `OrderPage.test.tsx`; AC-2 — 429/retry в `AdminOrderPage.tsx`
  (`AdminOrderPaymentCard`) + `AdminOrdersPage.test.tsx`; AC-3 —
  уникальные keys `buyer-actions-${order.id}` / `manual-ack-${order.id}` +
  regression с `console.error` spy; AC-4 — таблица аудита в `report.md`;
  AC-5–7 — evidence, targeted vitest, `pnpm verify` с
  `DATABASE_URL_TEST`, prettier/diff-check/size.
- **Не трогаю:** `ru.ts`/i18n, API, `packages/shared`, миграции,
  `openspec/specs/`, `tasks.md`, state/board/README/sprint/events, чужие
  task-папки, зависимости, `OrdersPage.tsx`/`AdminOrdersPage.tsx` без
  реального пробела; существующие тесты не ослабляю; не коммичу/пушу/PR/
  merge.
- **Стоп-условие:** AC противоречит спеке или нужны новые
  тексты/i18n-ключи; нужно менять API/shared/миграции/файлы вне owns;
  тест не падает по ожидаемой причине или приходится ослаблять
  существующие тесты; 3 неудачи; нужно решение владельца/PO/Architect —
  остановлюсь и зафиксирую блокер в report/handoff.

## Сделано

- Файлы:
  - `apps/web/src/pages/OrderPage.tsx` — 429 → `payment.read.rateLimited`
    (иначе `order.payment.readError`); keys `buyer-actions-${order.id}` /
    `manual-ack-${order.id}`.
  - `apps/web/src/pages/AdminOrderPage.tsx` — `rateLimited` в
    `AdminOrderPaymentCard`, 429 → `payment.read.rateLimited`, иначе
    `payment.read.error`.
  - `apps/web/src/pages/OrderPage.test.tsx` — buyer 429/non-429,
    duplicate-key spy, reset при смене `order.id`.
  - `apps/web/src/pages/AdminOrdersPage.test.tsx` — seller 429/retry.
  - `evidence/` — RED/GREEN/REFACTOR, verify, prettier, diff-check,
    size, [audit-c5.md](evidence/audit-c5.md),
    [post-merge verify](evidence/post-merge-verify-7ba2028.txt).
- Коммит: `ae9d92e`.
- PR: #162 merged `7ba2028`.
- Обновлено: merged `7ba2028`; post-merge verify exit 0.
- Review: APPROVE (`.scrum/reviews/S5-1a-c5.md`).
- Evidence: [evidence/](evidence/),
  [post-merge-verify-7ba2028.txt](evidence/post-merge-verify-7ba2028.txt).

## Осталось

- Следующий шаг: C5 закрыт (PR #162 merged `7ba2028`); следующие шаги
  по 08: B5c, A7, C1, C4, C6, D1–D4, D6, D7 и owner/legal A7a/D5.
- Что не делать: не возвращаться к C5 (merged PR #162), не менять
  `ru.ts`, API/shared/миграции, `OrdersPage.tsx`, `AdminOrdersPage.tsx`,
  `AdminDeliveryCard.tsx`, `openspec/specs/`, state/board/README/sprint/
  events; не расширять скоуп C5 на чужие пункты 08.
- Зависимости/блокеры: нет.

## Грабли

- Свежий worktree: перед vitest нужен `pnpm --filter @localhand/shared
  build && pnpm --filter @localhand/i18n build`, иначе импорт
  `@localhand/shared` не резолвится.
- Duplicate-key warning воспроизводится на buyer manual shipped заказе
  при включённых `VITE_BUYER_CONFIRM_DELIVERED_ENABLED` и
  `VITE_MANUAL_DELIVERY_ACK_ENABLED` (оба sibling-элемента имели
  `key={order.id}`).
- `AdminOrderPaymentCard` сохраняет точку после `payment.read.error`
  (`payment.read.error` + `.`), поэтому тест non-429 ждёт
  «Статус оплаты недоступен.».

## Проверки

| Команда | Exit | Результат |
|---|---:|---|
| `pnpm --filter @localhand/web exec vitest run src/pages/OrderPage.test.tsx src/pages/AdminOrdersPage.test.tsx` | 0 | 2 files / 69 tests passed (после REFACTOR) |
| `DATABASE_URL_TEST=postgres://localhand@127.0.0.1:55482/localhand_test pnpm verify` | 0 | typecheck/lint/format/check:public/check:i18n/test/build/openspec; web 404, api 511, openspec 12 passed |
| post-merge verify на `7ba2028` | 0 | exit=0; openspec 12 passed ([log](evidence/post-merge-verify-7ba2028.txt)) |
| `pnpm exec prettier --check` (owned files) | 0 | clean |
| `git diff --check` | 0 | clean |
| size | — | 208 additions / 5 deletions (≤1200) |

## Открытые треды

- `#task-S5-1a-c5`: нет.
- `#spec`: нет.
- Review: APPROVE (`.scrum/reviews/S5-1a-c5.md`); см. [report.md](report.md)
  и [audit-c5.md](evidence/audit-c5.md).

## Doc change

- C5 `[x]` в `tasks.md` (PR #162); `No doc change: UI использует
  существующие i18n-ключи payment.read.rateLimited/order.payment.readError.`

## Read-back получателя

- ожидается от получателя.
