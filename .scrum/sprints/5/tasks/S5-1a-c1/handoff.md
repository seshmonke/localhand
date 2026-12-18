# Handoff: S5-1a-c1 — C1 web RED/quality coverage

> **Context:** `status: done` · `updated: 2026-12-18` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-1a-c1` · `change: 08-order-lifecycle` ·
> `branch: task/S5-1a-c1-red` · `base: origin/main 5342f6c` · `head: af89b0a` ·
> links: [brief](brief.md) · [report](report.md) · [audit](evidence/c1-audit.md) ·
> [coverage matrix](evidence/c1-coverage-matrix.md) ·
> [orchestrator verify](evidence/orchestrator-verify.txt)

## Read-back (до первой правки)

«Понял: задача S5-1a-c1 закрывает C1 change 08-order-lifecycle на web:
нужен аудит существующих тестов по статусам shipped/delivered,
buyer/seller actions, истории `<ol>/<time>`, 409 refetch
(payment/deliver/ship), отсутствию pay-кнопки после оплаты
(new vs paid/shipped/delivered/pending/manual_review), а также
loading/error и клавиатуре/focus/aria-live; затем negative controls
временными мутациями web-кода с фиксацией падения теста по ожидаемой
причине и откатом; добавить только реальные пробелы в web-тесты; снять
coverage или ручную матрицу branch/condition → тест; прогнать targeted
web tests, полный `pnpm verify` с `DATABASE_URL_TEST`, prettier и
diff-check, проверить размер ≤ 1200 и отсутствие абсолютных путей.

Делаю: аудит в `evidence/c1-audit.md` с file:line и статусами; при
необходимости минимальные тесты/assertions в
`apps/web/src/pages/OrderPage.test.tsx`, `OrdersPage.test.tsx`,
`AdminOrdersPage.test.tsx`,
`apps/web/src/components/admin/AdminDeliveryCard.test.tsx`,
`apps/web/src/components/orders/*`; временные мутации только в
`OrderPage.tsx`/`AdminOrderPage.tsx`/`OrdersPage.tsx`/`AdminOrdersPage.tsx`/
`AdminDeliveryCard.tsx` для negative control с откатом; evidence
`evidence/nc-*.txt`, coverage/матрица, проверки; только потом
`report.md`/`handoff.md`.

Не трогаю: API, shared, `packages/i18n`/`ru.ts`, миграции,
`openspec/specs/`, `tasks.md`, state/board/README/sprint/events, чужие
task-папки, зависимости; не коммичу/пушу/PR/merge; production-код не
меняю без реального RED-дефекта (тогда минимальный фикс с RED→GREEN).

Стоп-условие: нужно production-изменение шире минимального RED-дефекта;
тест не падает по ожидаемой причине; ослабление существующих тестов;
> 1200 additions; 3 неудачи подряд; дыра в спеке или конфликт
контрактов → стоп и сообщение в `#spec`/`#task-N`.»

## Сделано

- Аудит: `evidence/c1-audit.md` — статусы shipped/delivered,
  seller/buyer actions, история `<ol>/<time>`, 409 refetch
  payment/deliver/ship, отсутствие pay-кнопки после оплаты, связанные
  loading/error, keyboard/focus/aria-live; file:line и статусы.
- Добавлены/усилены тесты только в 3 `*.test.tsx` (721 additions,
  ≤ 1200):
  - `OrderPage.test.tsx`: waiting confirm `in_transit`, cancel/pending,
    409 `order_already_paid`/`payment_requires_review`, paid без
    платежа, payment_pending, delivered badge, top-level loading/error/
    401, evidence 429/401, ack 401/404/409, payment loading,
    payMutation.onError 429/network/generic; усилены `<ol>/aria-live/
    time`, 409 events refetch + retry.
  - `AdminOrdersPage.test.tsx`: page-level 409 refetch ship/deliver,
    top-level loading/error/401.
  - `AdminDeliveryCard.test.tsx`: seller history loading/429/generic/
    401, delivered read-only напрямую; усилены `<ol>/aria-live/time`.
- Ревью C1: удалён ложный claim про отсутствие case
  `invalid_order_transition` в `shipErrorMessage` (case есть в
  `AdminDeliveryCard.tsx:106-107`, `:137-138`); матрица/аудит/отчёт
  исправлены, добавлены тесты на `payMutation.onError` и payment
  loading.
- Negative controls: 9 временных мутаций (nc-01…nc-09), каждая уронила
  целевой тест по ожидаемой причине (exit 1), откат подтверждён;
  production diff пуст. Логи: `evidence/nc-*.txt`.
- Coverage: прогон недоступен без `@vitest/coverage-v8`
  (`evidence/coverage-attempt.txt`); ручная матрица
  `evidence/c1-coverage-matrix.md` + остаточные ветви в audit §3.
- Проверки: targeted 239/239 exit 0 (`evidence/c1-targeted-fix.txt`);
  `pnpm verify` exit 0 на `localhand_c1_test` (`evidence/orchestrator-verify.txt`,
  web 433/433, API 546/546, shared 219/219, i18n 4/4, strict 12/12);
  prettier/diff-check exit 0; size 721 (`evidence/c1-size.txt`).
  Коммит-основание: `af89b0a` (`test(web): close C1 payment error and
  loading coverage gaps`).

## Осталось

- Координатору: commit/PR/review не-автора; merge не делал.
- Отдельным PBI при желании: coverage-провайдер и остаточные ветви
  (audit §3).
- Вне скоупа C1: C6/C7/D1/D3/D4/D5/D6/D7/A2b, архивирование change 08.

## Блокеры

- Нет.

## Грабли

- Test DB `127.0.0.1:55482/localhand_test` общий: параллельные прогоны
  других воркеров вызывают взаимные `TRUNCATE` и ложные DB-падения.
  Финальный `pnpm verify` на базе `5342f6c`/`af89b0a` — на изолированной
  `localhand_c1_test` (exit 0, `evidence/orchestrator-verify.txt`).
- В `BuyerDeliveryActions` `orderKeys.detail(id)` — префикс
  `orderKeys.events(id)`, поэтому invalidation detail задевает events;
  NC-06 проверяет именно 409-refetch целиком (order+events).

## Открытые треды

- `#task-S5-1a-c1`: отчёт/evidence готовы, ждёт commit/PR координатора.
- `#spec`: не требуется — поведение уже в main; `No spec change`.

## Doc change

- `No spec change: поведение уже в main; добавлены RED/quality controls`.
- Host docs/`openspec/specs/`/`tasks.md` не менялись.
