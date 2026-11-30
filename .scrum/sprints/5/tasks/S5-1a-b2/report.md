# Report: Task S5-1a-b2 — lifecycle manual evidence/ack/S3 (B2)

> **Context:** `status: done` · `updated: 2026-11-30` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-1a-b2` · `change: 08-order-lifecycle` ·
> links: [brief](brief.md) · [handoff](handoff.md) · [evidence](evidence/)

## Итог для координатора (≤ 10 строк)

- Статус: **done (B2)**; B1 тесты не ослаблены, добавлены B2 AC.
- Сделано: manual seller deliver evidence/ack в одной tx, acknowledge,
  upload-url/read evidence с private S3, clean-only preview, env/S3,
  `markManualDelivered`, deferred binary cookie/max-50.
- Commit: см. handoff (SHA возвращён); PR **#122**, push — оркестратор.
- Evidence: [evidence/](evidence/).
- Size additions: **1198** code+tests (лимит; все файлы в `evidence/size.txt`).
- Tests: targeted 20/20, API 442/442, verify 0.
- B6: payments late/replay/new-key подтверждены `payments-b6.txt`.
- Residual: AV scanner пишет `scan-status` metadata; legal source OPEN;
  A7a retention — owner OPEN.
- Doc change: threat model API↔S3, `.env.example` S3 private bucket/forcePathStyle/TTL, runbook storage.

## Review fixes #122

- P1-1: B2-тесты разделены по AC; RED per-AC на B1 base, ack отдельно;
  B6 — verification, RED невозможен (A2 уже в main).
- P1-2: authz-loop +4 ручки; partial ack 2-of-3, sellerAck=false/terms
  missing, storage=null, foreign key, evidence_not_found/invalid.
- P2-1: buyer ack — `BuyerAckScope` без `manual_delivery`; 400-тест;
  seller ack scope не изменён.
- `hasBuyerAcknowledged` сверяет version+hash.
- invalid UTF-8 cookie; sizeBytes подписан `ContentLength`; forcePathStyle
  configurable; S3 boundary в threat model; `.env.example` policy note.
- Security P2-1: oversized object удаляется и 400 `manual_evidence_invalid`,
  не orphan; presigned URL подписывает ContentLength; storage unit-test
  (upload TTL 600, read TTL 300, forcePathStyle path).
- Security P2-2: `S3_EVIDENCE_BUCKET` + private/public-access-block и
  CORS в runbook; AV external owner D5/close 08; flag default false;
  live smoke — owner residual, не выдан за доказанный.
- Security P3: storageKey schema 400; read content-type/size; preview
  https/localhost-dev; S3_ENDPOINT https-only; TTL 300; upload только
  paid/shipped (new/payment_pending/delivered/canceled/failed 409);
  oversized → 400 + delete; checksum mode; vitest sequence non-concurrent.
- Security P3-1: `MANUAL_EVIDENCE_FILES_ENABLED=true` требует полный
  S3_EVIDENCE_BUCKET/S3 и bucket ≠ S3_BUCKET; fallback на media bucket
  убран, env-тест.
- Security P3-3: runbook IAM `s3:DeleteObject`; delete error → объект
  остаётся, лог `{code:"evidence_delete_failed", order_id}` через
  app logger (route/service line), orphan cleanup; HeadObject =
  `s3:GetObject`.
- Buyer deliver body regression: `[]`/`0`/`false` → 400 `invalid_request`;
  `isEmptyBody` + array guard. Read 200 assertion восстановлен.
- Max 50 evidence DTO assertion уже в A1/shared contract; отдельно не дублируется.
- size 1198; report PR #122.

## AC и evidence

| AC | Проверка | Результат | Ссылка |
|---|---|---|---|
| B3/B3a manual deliver | evidence/ack обязательны, partial ack 2-of-3 409, hash mismatch 409, foreign key 400, missing object 404, одна tx, replay 200 | pass | `evidence/green-b2.txt` |
| B4a acknowledge | 3 mandatory scopes, idempotent, buyer-only enum (manual_delivery 400), 404 foreign | pass | `evidence/green-b2.txt` |
| B4a upload-url | files gate 409, storage=null 409, enabled 200, key prefix, https PUT + ContentLength, delivered 409, TTL, 404 foreign | pass | `evidence/green-b2.txt` |
| B4a evidence read | buyer/seller same, DTO без storageKey/sha/actor, clean-only preview, pending/bad type → null, deleted → [] | pass | `evidence/green-b2.txt` |
| B4b seller_reported/paid/429 | manual ship без evidence → `seller_reported`; paid deliver 409; 429 state unchanged | pass | `evidence/green-b2.txt` |
| B6 payments | late/replay webhook no lifecycle; new key 409; failed-key retry gated | pass | `evidence/payments-b6.txt` |
| Deferred | invalid UTF-8 cookie → 401; events contract cap 50 | pass | `evidence/green-b2.txt` |
| Verify | `pnpm verify` 0; openspec 08 valid; i18n 0; diff-check clean | pass | `evidence/verify.txt`, `evidence/openspec-08.txt`, `evidence/i18n.txt`, `evidence/diff-check.txt` |

## TDD / ATDD

- RED-harness: на B1 base временно снят no-store assertion wrapper,
  чтобы падение было по статусу; authz regression guard — часть P1-2,
  не RED. RED per-AC: ack 404 вместо 200; manual deliver
  400 вместо 409; upload-url 404 вместо 409; storage=null 404 вместо
  409; read 404 вместо 200 — `evidence/red-b2.txt`, ack отдельно
  `evidence/red-b2-ack.txt`; storage unit — module missing
  `red-b2-storage.txt`.
- B6 нельзя RED на B1 base: A2-код уже в main; это verification, не
  test-after — `evidence/payments-b6.txt`.
- GREEN: `vitest run src/env.test.ts src/orders/manual-evidence.storage.test.ts src/orders/order-lifecycle.route.db.test.ts` — 67/67 (lifecycle 20/20); API 442/442 — `evidence/green-b2.txt`.
- B1 tests: не удалены/не ослаблены; добавлены B2/authz/negative и
  deferred.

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
| `pnpm verify` (DATABASE_URL_TEST) | 0 | api 442, shared 171, web 287, openspec 11 |
| lifecycle DB test | 0 | 19 passed + storage 1 |
| payments B6 targeted | 0 | 2 passed, 32 skipped |
| `openspec validate 08 --strict` | 0 | valid |
| `pnpm check:i18n` | 0 | baseline 0 |
| `git diff --check main...HEAD` | 0 | clean |

## Doc change и drift

- `docs/quality/threat-model.md`: API↔S3 boundary, private prefix,
  ContentLength, clean-only GET; `.env.example`: private bucket policy,
  `S3_FORCE_PATH_STYLE` (default virtual-hosted).
- Stale claims: исправлены — PR #122, size 1198, tests 20/442.
- Legal source/review terms/ack — OPEN (owner/legal), не блокирует код.
- AV scanner contract: API читает `scan-status` metadata; сам scanner —
  внешний контур, не заявлен сделанным.
- S3 presigner — тонкая обёртка SDK; API-тесты используют fake storage.
  Live smoke с реальным bucket — на preview/деплое, не доказан здесь.
- previewUrl содержит key в path (presigned by design); `evidenceRef`
  не хранится отдельно (только storage_key/sha256); AV/retention/legal —
  OPEN (owner: DevSecOps/Legal, close 08 / legal review).
- P2-1 security: ContentLength подписан; oversized object удаляется и
  409; checksum/live Selectel smoke — owner DevSecOps, до live.
- P2-2 security: `S3_EVIDENCE_BUCKET`, private/public-access-block и
  CORS — runbook; AV external owner D5/close 08; flag default false.
- P3: storageKey schema 400; read content-type/size; preview https-only;
  S3_ENDPOINT http только localhost/dev; TTL 300 синхронизирован;
  upload после delivered 409; `requestChecksumCalculation=WHEN_REQUIRED`;
  vitest sequence non-concurrent; cookie `\xff\xfe`.

## Handoff

- Что осталось: review не-автора; D5-ссылки API-тестов; D1/D3/D4;
  A7a retention/erasure; legal OPEN.
- Грабли: evidence insert и delivery/order events в одной tx; replay
  после delivered до evidence-валидации; clean-only preview.
- Следующий шаг: PR B2 → review.

## Блокеры

- Нет для B2. Push не выполнялся (среда запрещает) — SHA у оркестратора.
