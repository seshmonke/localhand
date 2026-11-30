# Report: Task S5-1a-b1 — lifecycle API core (B1)

> **Context:** `status: done` · `updated: 2026-11-30` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-1a-b1` · `change: 08-order-lifecycle` ·
> links: [brief](brief.md) · [handoff](handoff.md) · [evidence](evidence/)

## Итог для координатора (≤ 10 строк)

- Статус: **done (B1)**, готов к PR; B2 не входит.
- Сделано: ship manual/CDEK в одной tx, buyer deliver, seller CDEK
  deliver, events, authz/404/409/429/no-store/body limit, state/audit.
- Commit: см. handoff; PR не открыт (push запрещён средой).
- Evidence: [evidence/](evidence/).
- Size additions: **1096** code+tests (цель ≤1200, 1000–1100 — попал).
- Блокеры: нет для B1. B2 (ack/manual evidence/S3/`markManualDelivered`)
  — после merge B1.
- Doc change: `No doc change: API реализует спеку 08; API-ссылки
  threat model — D5.`

## AC и evidence

| AC | Проверка | Результат | Ссылка |
|---|---|---|---|
| Manual ship + replay | track match/400, tx delivery+order events, replay 200 | pass | `evidence/green.txt` |
| CDEK ship | body 400, `created` 409, `in_transit` 200, delivery не меняется | pass | `evidence/green.txt` |
| Buyer deliver | CDEK-only, 409-коды, replay 200 | pass | `evidence/green.txt` |
| Seller CDEK deliver | delivered 200, иначе 409, replay 200 | pass | `evidence/green.txt` |
| Events | scoped buyer/seller, ascending, PII-free, пустой старый заказ | pass | `evidence/green.txt` |
| Authz/rate/errors | 401/404/409/413/429, no-store, 401 до 429, body limit | pass | `evidence/green.txt` |
| Logs | только `order_id/from_status/to_status/actor_role/code` | pass | `evidence/green.txt` |
| Verify | `pnpm verify` 0; API 431; openspec 08 valid; i18n baseline 0 | pass | `evidence/verify.txt`, `evidence/openspec-08.txt`, `evidence/i18n.txt` |

## TDD / ATDD

- RED: тест `order-lifecycle.route.db.test.ts` не импортировался до
  появления route/service — `evidence/red.txt`.
- GREEN: targeted `vitest run src/orders/order-lifecycle.route.db.test.ts`
  — 9/9 passed — `evidence/green.txt`.
- Full API: 49 files / 431 tests — `evidence/api-tests.txt`.
- Refactor: prettier/typecheck после GREEN; поведение не менялось.

## Изменения

- Новые: `apps/api/src/orders/order-lifecycle.route.ts` (210),
  `order-lifecycle.service.ts` (311),
  `order-lifecycle.route.db.test.ts` (515).
- Изменены: `apps/api/src/app.ts` (+2, регистрация),
  `apps/api/src/delivery/shipment.service.ts` (+54,
  `markManualSellerReported`).
- Контракты/схема/миграции: не менялись (A1 `0007` уже в main).
- Зависимости: не добавлялись.
- B2 (не входит): acknowledge, upload-url/read evidence, S3/presigner,
  shared read DTO, `markManualDelivered`, manual seller deliver
  evidence/ack, env S3 settings, B6 verification.

## Проверки

| Команда | Exit | Вывод (хвост) |
|---|---:|---|
| `pnpm verify` (DATABASE_URL_TEST) | 0 | api 431, shared 170, web 287, openspec 11 |
| lifecycle core DB test | 0 | 9 passed |
| `openspec validate 08 --strict` | 0 | valid |
| `pnpm check:i18n` | 0 | baseline 0 findings |

## Doc change и drift

- `No doc change: API реализует утверждённую спеку 08; ссылки
  threat model на API-тесты добавляет D5 (owner QA).`
- Stale claims: none.
- Обещание теста: `order-lifecycle.route.db.test.ts` в evidence.

## Handoff

- Что осталось: B2 на базе этой ветки; review B1 не-автора; D1/D5.
- Грабли: replay до вставки события; manual delivery status/event
  пишет только `shipment.service` в tx lifecycle.
- Следующий шаг: merge B1 → ветка B2.

## Блокеры

- Нет для B1. Push недоступен (permission denied) — SHA возвращается
  оркестратору.
