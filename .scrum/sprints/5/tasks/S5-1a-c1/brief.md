# S5-1a C1 — seller CDEK deliver UI (test-first)

Sprint 5 · cycle 3 · срез S5-1a, change 08 · T2-путь, UI только ·
base — main после Task 2 (`d9787b4` + close docs). Флаги off.

## Цель

Продавец на `/admin/orders/:id` может отметить доставку СДЭК, когда
перевозчик уже сообщил `delivered`. Ручная доставка/evidence/ack — C2,
не в этом срезе. Сервер не меняется.

## AC

- [ ] Флаг `VITE_SELLER_DELIVER_ACTIONS_ENABLED` default `false`:
      deliver-действие скрыто, запросов нет; ship C-B2a не меняется.
- [ ] CDEK, delivery `created`/`in_transit`: действие недоступно,
      видимый hint «СДЭК ещё не сообщил о доставке», без запроса.
- [ ] CDEK, delivery `delivered`, заказ `shipped`: кнопка
      «Отметить доставленным»; POST `/seller/orders/:id/deliver` без
      тела; успех → refetch order/events/delivery, read-only, статус
      delivered.
- [ ] 409/429: сообщение по коду, refetch, форма/состояние не ломаются;
      повтор доступен по правилам сервера.
- [ ] a11y: labels/hint через `aria-describedby`, focus после успеха,
      pending/disabled; axe 320/1440 light/dark off/on.
- [ ] Copy: новые строки (кнопка/hint/success/error) — Copywriter review
      не-автора, slop/motif; legal OPEN не выдавать за финал.

## Границы

`apps/web` + `packages/i18n/src/resources/ru.ts` + тесты/e2e a11y;
никаких API/shared/серверных изменений, ручной доставки/evidence/ack,
buyer UI, флагов files, миграций. #128 не источник кода. Реальные
сети/прод не использовать; флаги по умолчанию off.

## Evidence

RED/GREEN component/page, typecheck, web tests, axe lifecycle, verify,
size ≤400 code+tests. Report/handoff в task folder.
