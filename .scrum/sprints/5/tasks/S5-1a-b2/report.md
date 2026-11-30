# Report: Task S5-1a-b2 — lifecycle manual evidence/ack/S3 (B2)

> **Context:** `status: done` · `updated: 2026-11-30` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-1a-b2` · `change: 08-order-lifecycle` ·
> links: [brief](brief.md) · [handoff](handoff.md) · [evidence](evidence/)

## Итог для координатора (≤ 10 строк)

- Статус: **done (B2)**; B1 тесты не ослаблены, добавлены B2 AC.
- Сделано: manual seller deliver evidence/ack в одной tx, acknowledge,
  upload-url/read evidence с private S3, clean-only preview, env/S3,
  `markManualDelivered`, deferred binary cookie/max-50.
- Commit: см. handoff (SHA возвращён); PR не открыт, push — оркестратор.
- Evidence: [evidence/](evidence/).
- Size additions: **1062** code+tests (≤1200).
- Tests: targeted 16/16, API 438/438, verify 0.
- B6: payments late/replay/new-key подтверждены `payments-b6.txt`.
- Residual: AV scanner пишет `scan-status` metadata; legal source OPEN;
  A7a retention — owner OPEN.
- Doc change: threat model 08 уже содержит residual; новых host-доков нет.

## AC и evidence

| AC | Проверка | Результат | Ссылка |
|---|---|---|---|
| B3/B3a manual deliver | evidence/ack обязательны, 409-коды, одна tx, delivery `delivered`, `delivery_events`, evidence/ack rows, replay 200 | pass | `evidence/green.txt` |
| B4a acknowledge | 3 mandatory scopes, idempotent same version, 404 foreign, no PII | pass | `evidence/green.txt` |
| B4a upload-url | files gate 409, enabled 200, key prefix, https presigned PUT, TTL, 404 foreign | pass | `evidence/green.txt` |
| B4a evidence read | buyer/seller same, DTO без storageKey/sha/actor, signed GET clean only, pending → null preview, deleted → [] | pass | `evidence/green.txt` |
| B4b seller_reported/paid/429 | manual ship без evidence → `seller_reported`; paid deliver 409; 429 state unchanged | pass | `evidence/green.txt` |
| B6 payments | late/replay webhook no lifecycle; new key 409; failed-key retry gated | pass | `evidence/payments-b6.txt` |
| Deferred | binary cookie → 401; events contract cap 50 | pass | `evidence/green.txt` |
| Verify | `pnpm verify` 0; openspec 08 valid; i18n 0; diff-check clean | pass | `evidence/verify.txt`, `evidence/openspec-08.txt`, `evidence/i18n.txt`, `evidence/diff-check.txt` |

## TDD / ATDD

- RED: поведенческий — main B1 без B2-роутов: manual deliver 400 вместо
  409, upload-url 404 вместо 409; 2 failed, 14 passed (16) —
  `evidence/red.txt`.
- GREEN: targeted 16/16; API 438/438.
- B1 tests: не удалены/не ослаблены; добавлены B2-кейсы и deferred.

## Изменения

- Новые: `apps/api/src/orders/manual-evidence.storage.ts` (S3 presigner,
  head/metadata scan-status).
- Изменены: `order-lifecycle.route.ts` (ack/upload/read, seller deliver
  body/options), `order-lifecycle.service.ts` (evidence/ack/tx/clean),
  `delivery/shipment.service.ts` (`markManualDelivered`), `app.ts`, `env.ts`
  (S3 settings), `packages/shared/.../order.ts` (+read DTO),
  contract-test, `package.json` (AWS SDK 3.1178.0 из ADR 0001).
- Схема/миграции: не менялись; scan-status — S3 metadata, не БД.
- UI/11/specs/state/board не тронуты.

## Проверки

| Команда | Exit | Вывод (хвост) |
|---|---:|---|
| `pnpm verify` (DATABASE_URL_TEST) | 0 | api 438, shared 171, web 287, openspec 11 |
| lifecycle DB test | 0 | 16 passed |
| payments B6 targeted | 0 | 2 passed, 32 skipped |
| `openspec validate 08 --strict` | 0 | valid |
| `pnpm check:i18n` | 0 | baseline 0 |
| `git diff --check main...HEAD` | 0 | clean |

## Doc change и drift

- `No doc change: B2 реализует спеку 08; threat model 08 уже содержит
  residual rate/metrics/self-purchase.`
- Stale claims: none.
- Legal source/review terms/ack — OPEN (owner/legal), не блокирует код.
- AV scanner contract: API читает `scan-status` metadata; сам scanner —
  внешний контур, не заявлен сделанным.
- S3 presigner — тонкая обёртка SDK; API-тесты используют fake storage.
  Live smoke с реальным bucket — на preview/деплое, не доказан здесь.

## Handoff

- Что осталось: review не-автора; D5-ссылки API-тестов; D1/D3/D4;
  A7a retention/erasure; legal OPEN.
- Грабли: evidence insert и delivery/order events в одной tx; replay
  после delivered до evidence-валидации; clean-only preview.
- Следующий шаг: PR B2 → review.

## Блокеры

- Нет для B2. Push не выполнялся (среда запрещает) — SHA у оркестратора.
