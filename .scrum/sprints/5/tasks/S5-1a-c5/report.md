# Report: Task S5-1a-c5 — C5 UI statuses, payment cards, 429 и duplicate key

> **Context:** `status: done` ·
> `updated: 2026-12-18` · `owner: scrum-worker` · `sprint: 5` ·
> `task: S5-1a-c5` · `change: 08-order-lifecycle` · `tier: T2-путь, UI` ·
> `branch: task/S5-1a-c5-closeout` · `base: origin/main 7ba2028` ·
> links: [brief](brief.md) · [handoff](handoff.md) ·
> [evidence](evidence/) ·
> [spec](../../../../../openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md)

## Итог для координатора (≤ 10 строк)

- Статус: **done** — PR #162 merged `7ba2028`; review APPROVE
  (`.scrum/reviews/S5-1a-c5.md`).
- Сделано: buyer `/orders/:id` и seller `/admin/orders/:id` показывают
  `payment.read.rateLimited` с retry на 429 чтения оплаты, non-429
  сохраняют прежние тексты; в `OrderPage` уникальные React keys
  `buyer-actions-${order.id}` / `manual-ack-${order.id}` убрали
  duplicate-key warning на manual shipped заказе и сохранили reset по
  `order.id`.
- Аудит AC-4: все остальные требования C5 закрыты существующими тестами,
  таблица — [audit-c5.md](evidence/audit-c5.md); новые тесты только на
  реальные пробелы AC-1/AC-3.
- PR/commit: commit `ae9d92e`, PR #162 merged `7ba2028`.
- Evidence: [evidence/](evidence/) — RED/GREEN/REFACTOR, targeted,
  verify, prettier, diff-check, size, audit,
  [post-merge verify](evidence/post-merge-verify-7ba2028.txt).
- Проверки: targeted vitest 69/69 exit 0; `pnpm verify` exit 0 (с
  `DATABASE_URL_TEST`); prettier/diff-check exit 0; size 208/5 additions
  (≤1200).
- Блокеры/риски: нет.
- Doc change / C5: C5 `[x]` в `tasks.md` (PR #162); `No doc change: UI
  использует существующие i18n-ключи
  payment.read.rateLimited/order.payment.readError.`

## AC и evidence

| AC | Проверка | Результат | Ссылка |
|---|---|---|---|
| AC-1: buyer 429 → `payment.read.rateLimited` + retry; non-429 → `order.payment.readError` + retry; ключи не менялись | новые тесты `OrderPage.test.tsx:992`, `:1021`; targeted vitest; `ru.ts` не менялся | pass | [red-targeted.txt](evidence/red-targeted.txt), [refactor-targeted.txt](evidence/refactor-targeted.txt), [audit-c5.md](evidence/audit-c5.md) |
| AC-2: seller `AdminOrderPaymentCard` 429 → `payment.read.rateLimited` + retry; non-429 → `payment.read.error`; retry работает | новый тест `AdminOrdersPage.test.tsx:690`; существующий non-429 `:665` | pass | [red-targeted.txt](evidence/red-targeted.txt), [refactor-targeted.txt](evidence/refactor-targeted.txt) |
| AC-3: уникальные keys с `order.id`; manual shipped без duplicate-key warning; reset состояния при смене `order.id` | новые тесты `OrderPage.test.tsx:246` (console.error spy: до фикса ловит duplicate key, после — чист) и `:289` (проверяет сброс состояния при переходе 42→43; сам не различает key vs unmount при loading, поэтому уникальность keys с `order.id` дополнительно подтверждена duplicate-key spy) | pass | [red-targeted.txt](evidence/red-targeted.txt), [refactor-targeted.txt](evidence/refactor-targeted.txt) |
| AC-4: аудит остальных требований C5 по существующим тестам; таблица file:line; новые тесты только на реальные пробелы | таблица 7 требований C5 + 3 закрытых пробела; реальных пробелов AC-4 нет, дополнительные тесты не писались | pass | [audit-c5.md](evidence/audit-c5.md) |
| AC-5: TDD RED (3 ожидаемых падения) → минимальный код → GREEN → REFACTOR; существующие тесты не ослаблены | RED: 3 failed / 65 passed (68); GREEN: 68/68; REFACTOR после prettier + reset-теста: 69/69 | pass | [red-targeted.txt](evidence/red-targeted.txt), [green-targeted.txt](evidence/green-targeted.txt), [refactor-targeted.txt](evidence/refactor-targeted.txt) |
| AC-6: targeted web-тесты, полный `pnpm verify`, diff-check, prettier, size ≤1200 | targeted exit 0; verify exit 0; prettier exit 0; diff-check exit 0; size 208 additions / 5 deletions | pass | [verify.txt](evidence/verify.txt), [prettier.txt](evidence/prettier.txt), [diff-check.txt](evidence/diff-check.txt), [size.txt](evidence/size.txt) |
| AC-7: doc change | тексты/i18n не менялись; `No doc change` по brief | pass | этот отчёт, `ru.ts` diff отсутствует |

## TDD / ATDD

- RED: `pnpm --filter @localhand/web exec vitest run src/pages/OrderPage.test.tsx src/pages/AdminOrdersPage.test.tsx` →
  exit 1, `3 failed | 65 passed (68)`:
  - buyer 429: показан `order.payment.readError`, ожидался
    `payment.read.rateLimited`;
  - seller 429: показан `payment.read.error`, ожидался
    `payment.read.rateLimited`;
  - duplicate key: `console.error` spy поймал
    `Encountered two children with the same key, "42"`;
  - non-429 buyer тест (`order.payment.readError` + retry) прошёл до
    кода как regression-контроль существующего поведения.
  Лог: [red-targeted.txt](evidence/red-targeted.txt).
- GREEN: минимальный код в `OrderPage.tsx` (429-ветка + keys) и
  `AdminOrderPage.tsx` (`rateLimited` prop в `AdminOrderPaymentCard`),
  та же команда → exit 0, `68 passed (68)`:
  [green-targeted.txt](evidence/green-targeted.txt).
- REFACTOR: prettier по owned-файлам, добавлен reset-тест AC-3 (проходит
  до и после; проверяет сброс состояния при переходе 42→43, но не
  различает key vs unmount при loading, поэтому ключи дополнительно
  подтверждены duplicate-key spy), та же команда → exit 0, `69 passed (69)`:
  [refactor-targeted.txt](evidence/refactor-targeted.txt).
- ATDD happy/error: AC-1/AC-2 проверяют rate-limit (error) → retry →
  успешный ответ; AC-3 — manual shipped happy path + смена заказа.

## T2 evidence contract

- Threat model: не меняется — новых ручек/поверхностей/данных/authz/PII
  нет.
- Contract/property: не затронуты — `packages/shared`, API и контракты
  не менялись.
- SLO/логи: не меняются — новых endpoints/путей нет.
- Mutation/SAST/alert/RUM: действующее owner-исключение до Q1.0–Q1.6;
  field RUM — owner-исключение до публичного запуска.

## Изменения

- `apps/web/src/pages/OrderPage.tsx` — 429 → `payment.read.rateLimited`
  (иначе `order.payment.readError`) в ветке ошибки чтения оплаты;
  keys `buyer-actions-${order.id}` / `manual-ack-${order.id}`.
- `apps/web/src/pages/AdminOrderPage.tsx` — `AdminOrderPaymentCard`
  получает `rateLimited` (429) и показывает `payment.read.rateLimited`,
  иначе `payment.read.error` с точкой; retry не менялся.
- `apps/web/src/pages/OrderPage.test.tsx` — RED/GREEN тесты 429/non-429
  buyer reading, duplicate-key regression, сброс состояния при переходе
  42→43 (ключи подтверждены duplicate-key spy).
- `apps/web/src/pages/AdminOrdersPage.test.tsx` — RED/GREEN тест 429/retry
  seller detail payment reading.
- Контракты/схема: не менялись.
- Миграции/откат: N/A.
- Зависимости: не добавлялись.

## Проверки

| Команда | Exit | Вывод (хвост) |
|---|---:|---|
| `pnpm --filter @localhand/web exec vitest run src/pages/OrderPage.test.tsx src/pages/AdminOrdersPage.test.tsx` | 0 | `Test Files 2 passed (2)`, `Tests 69 passed (69)` |
| `DATABASE_URL_TEST=postgres://localhand@127.0.0.1:55482/localhand_test pnpm verify` | 0 | typecheck/lint/format/check:public/check:i18n/test/build/openspec; web 404 tests, api 511 tests, openspec 12 passed |
| post-merge verify на `7ba2028` | 0 | exit=0; openspec 12 passed ([post-merge-verify-7ba2028.txt](evidence/post-merge-verify-7ba2028.txt)) |
| `pnpm exec prettier --check` (4 owned files) | 0 | `All matched files use Prettier code style!` |
| `git diff --check` | 0 | clean |
| size (`git diff --numstat`) | — | 208 additions / 5 deletions (code+tests; ≤1200) |
| `pnpm test:e2e` | N/A | не входит в C5/verify; lifecycle e2e уже покрыт D4 |

Логи: [verify.txt](evidence/verify.txt),
[post-merge-verify-7ba2028.txt](evidence/post-merge-verify-7ba2028.txt),
[prettier.txt](evidence/prettier.txt),
[diff-check.txt](evidence/diff-check.txt), [size.txt](evidence/size.txt).

## Doc change и drift

- Host-файл: C5 `[x]` в `tasks.md` (PR #162); `No doc change: UI
  использует существующие i18n-ключи
  payment.read.rateLimited/order.payment.readError.`
- Stale claims: none.
- Обещание теста: AC-1 → `OrderPage.test.tsx:992`, `:1021`; AC-2 →
  `AdminOrdersPage.test.tsx:690`; AC-3 → `OrderPage.test.tsx:246`,
  `:289`; AC-4 → [audit-c5.md](evidence/audit-c5.md).
- Старые имена/будущее как текущее: none.
- Абсолютные локальные пути в evidence заменены на `<worktree>`.

## Handoff

- Что осталось: C5 закрыт (PR #162 merged `7ba2028`); следующие шаги по
  08: B5c, A7, C1, C4, C6, D1–D4, D6, D7 и owner/legal A7a/D5; review
  APPROVE (`.scrum/reviews/S5-1a-c5.md`).
- Грабли: свежий worktree требует `pnpm --filter @localhand/shared build
  && pnpm --filter @localhand/i18n build` до vitest; duplicate-key
  warning воспроизводится на manual shipped заказе при обоих флагах on.
- Открытые треды: `#task-S5-1a-c5` — нет, `#spec` — нет.
- Следующий шаг: продолжить change 08 по оставшимся пунктам (B5c, A7,
  C1, C4, C6, D1–D4, D6, D7) и owner/legal A7a/D5.

## Блокеры

- нет.

## Read-back получателя (если передаётся)

«Понял: … Делаю: … Не трогаю: …»
