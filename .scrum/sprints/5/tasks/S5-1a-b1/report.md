# Report: Task S5-1a-b1 — lifecycle API core (B1)

> **Context:** `status: done` · `updated: 2026-11-30` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-1a-b1` · `change: 08-order-lifecycle` ·
> links: [brief](brief.md) · [handoff](handoff.md) · [evidence](evidence/)

## Итог для координатора (≤ 10 строк)

- Статус: **done (B1)**, PR **#121**; security/scrum review fixes внесены.
- Сделано: ship manual/CDEK в одной tx с advisory lock, buyer deliver,
  seller CDEK deliver, events, authz/404/409/413/429/no-store/body limit.
- Commit: review-fix HEAD (SHA возвращён); base PR #121 — `56e42d8`.
- Evidence: [evidence/](evidence/).
- Size additions: **1192** code+tests (≤1200).
- B1 trace: tasks B1(part)/B2/B2a/B3(CDEK)/B4(events)/B5; B3a/B4a/B4b/B6
  и manual evidence — B2, не закрываются этим PR.
- Блокеры: нет для B1; push — оркестратор.
- Doc change: threat model 08 residual (rate/metrics/self-purchase).

## Review fixes

- Security P2-1: `ship` теперь берёт `order:{id}` advisory lock первой
  строкой tx; pg_locks regression + 2×ship + ship+deliver.
- P3-1: `deliver` читает delivery `FOR UPDATE`; порядок lock единый.
- P3-2: rate keyGenerator имеет fallback `anonymous`, не 500; тест
  битых/без cookie — 401.
- P2-2 scrum: ship/seller deliver — один bucket `seller-lifecycle` 30;
  mixed test.
- P3-1 scrum: на replay body валидируется; CDEK `{trackNumber}` на
  shipped → 400, manual mismatch → 400.
- P1 scrum: AC-проверки восстановлены полностью: manual track/shippedAt,
  canceled/failed 409, buyer manual 409, buyer order_not_shipped,
  status в 409-цикле, event/status после 429, deliveredAt.
- P2-1: body-check после transition-гейтов; no delivery/manual no track/
  canceled + body → 409 `shipment_required`; manual mismatch → 400.
- P3-1: lock-тест poll до pg_locks waiter с timeout; unlock/release в finally.
- P2-2 CI flake CheckoutPage:374 локально не воспроизведён: web 287/287,
  verify 0; перегон CI — оркестратор.
- P3-4 scrum: no-store 200/401/404/409/413 проверяется wrapper-helper `call`
  на каждом lifecycle-ответе (реальные assertions, не имена тестов); 404-до-lock, payment_pending и
  seller `order_not_shipped` восстановлены. В B2 остались только
  binary cookie и max 50 (contract A1); lifecycle max events = 2 по DB.
- P3-3: residual in-memory rate/401 не лимитируется — threat model 08;
  metrics — owner D5, close 08; self-purchase — D1.

## AC и evidence

| AC | Проверка | Результат | Ссылка |
|---|---|---|---|
| Manual ship + replay | track match/400, tx delivery+order events, replay 200, body до replay | pass | `evidence/green.txt` |
| CDEK ship | body 400 даже на replay, `created` 409, `in_transit` 200 | pass | `evidence/green.txt` |
| Advisory lock | pg_locks waiter, 2×ship, ship+deliver, 404 до lock | pass | `evidence/green.txt` |
| Buyer deliver | CDEK-only, 409, replay 200 | pass | `evidence/green.txt` |
| Seller CDEK deliver | delivered 200, иначе 409, replay 200 | pass | `evidence/green.txt` |
| Events | scoped buyer/seller, ascending, PII-free, старый заказ пуст | pass | `evidence/green.txt` |
| Authz/rate/errors | 401/404/409/413/429, no-store на каждом ответе, общий seller bucket, body limit | pass | `evidence/green.txt` |
| Logs | только `order_id/from_status/to_status/actor_role/code` | pass | `evidence/green.txt` |
| Verify | `pnpm verify` 0; openspec 08 valid; i18n baseline 0 | pass | `evidence/verify.txt`, `evidence/openspec-08.txt`, `evidence/i18n.txt` |

## TDD / ATDD

- RED: поведенческий — app без lifecycle routes даёт 404 вместо
  401/400/200; 12 failed, 1 passed (13 tests) — `evidence/red.txt`.
  Для RED временно снят no-store assertion wrapper, чтобы падение было
  по статусу, а не по заголовку.
- GREEN: targeted 11/11 — `evidence/green.txt`; полный API — 431+.
- REFACTOR: prettier/typecheck; поведение не менялось.

## Изменения

- Новые: `apps/api/src/orders/order-lifecycle.route.ts`,
  `order-lifecycle.service.ts`, `order-lifecycle.route.db.test.ts`.
- Изменены: `apps/api/src/app.ts` (регистрация),
  `apps/api/src/delivery/shipment.service.ts`
  (`markManualSellerReported`), `docs/quality/threat-model.md` (residual).
- Контракты/схема/миграции: не менялись (A1 `0007` в main).
- Зависимости: не добавлялись.
- B2 (не входит): acknowledge, upload-url/read evidence, S3/presigner,
  shared read DTO, `markManualDelivered`, manual seller deliver
  evidence/ack, B3a/B4a/B4b/B6.

## Проверки

| Команда | Exit | Вывод (хвост) |
|---|---:|---|
| `pnpm verify` (DATABASE_URL_TEST) | 0 | api 435, shared 170, web 287, openspec 11 |
| lifecycle core DB test | 0 | 13 passed |
| `openspec validate 08 --strict` | 0 | valid |
| `pnpm check:i18n` | 0 | baseline 0 |
| `git diff --check main...HEAD` | 0 | clean |

## Doc change и drift

- Host-файл: `docs/quality/threat-model.md`, 08 residuals (rate 401,
  metrics owner D5, self-purchase D1).
- Stale claims: исправлены — PR #121 вместо «не открыт»; advisory lock
  теперь реален; B2/B3a/B4a/B4b/B6 и metrics не заявлены сделанными.
- Обещание теста: `order-lifecycle.route.db.test.ts` в evidence.

## Handoff

- Что осталось: B2 после merge B1; review B1; D1/D5.
- Грабли: replay после body-check; общий limiter instance для двух
  route; lock order advisory→order→delivery.
- Следующий шаг: merge B1 → B2.

## Блокеры

- Нет для B1. Push не выполнялся (среда запрещает) — SHA у оркестратора.
