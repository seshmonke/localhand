# Handoff: Task S5-1a-b2 — lifecycle manual evidence/ack/S3 (B2)

> **Context:** `status: done` · `updated: 2026-11-30` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-1a-b2` · `change: 08-order-lifecycle` ·
> links: [brief](brief.md) · [report](report.md) · [evidence](evidence/)

## Сделано

- Worktree `<worktree>`, ветка `task/S5-1a-b2-api` от `main 0da8b62`;
  PR **#122**, commit — HEAD (SHA возвращён). Push не выполнялся.
- Новые endpoints:
  - `POST /orders/:id/acknowledge` — 3 mandatory scopes, idempotent.
  - `POST /seller/orders/:id/manual-evidence/upload-url` — presigned PUT
    TTL 10 мин, key `manual-evidence/{orderId}/{uuid}`.
  - `GET /orders/:id/manual-evidence` и seller — signed GET TTL 5 мин
    только для clean; DTO без storage_key/sha256/actor.
- Seller manual deliver: evidence/ack обязательны, одна tx:
  order `shipped→delivered`, delivery `seller_reported→delivered`,
  `delivery_events`, `order_manual_evidence`, seller ack, order event.
- S3: `@aws-sdk/client-s3`/`s3-request-presigner` 3.1178.0 (ADR 0001);
  env `S3_*`; неполный S3/files flag false → 409.
- Clean-only: API читает S3 metadata `scan-status`; pending/infected не
  отдают preview и не принимаются deliver; scanner — внешний контур.
- B1 тесты не ослаблены; добавлены invalid UTF-8 cookie 401, events
  contract cap 50, authz/negative и B6 evidence.
- Evidence: [evidence/](evidence/).

## Review fixes #122

- P1-1: B2-тесты разделены по AC; RED per-AC на B1 base —
  `evidence/red-b2.txt`, ack отдельно `red-b2-ack.txt`; GREEN
  `green-b2.txt`. B6 — verification, RED невозможен (A2 в main).
- P1-2: authz-loop +4 ручки (ack/upload/buyer read/seller read);
  partial ack 2-of-3 409, sellerAck=false/terms missing 409, storage=null
  409, foreign key 400, missing object 404 evidence_not_found,
  manual_evidence_invalid.
- P2-1: buyer ack `BuyerAckScope` без `manual_delivery`; seller ack
  scope не изменён; 400-тест.
- `hasBuyerAcknowledged` = termsVersion + termsHash.
- Invalid UTF-8 cookie; ContentLength в presigned PUT; oversized object
  удаляется + 409; storage unit-test.
- P2-2: `S3_EVIDENCE_BUCKET`; private/public-access-block + CORS в
  runbook; AV external owner D5/close 08; flag default false.
- P3: storageKey schema; read content-type/size; preview https/localhost
  dev; S3_ENDPOINT https-only; upload TTL 600/read TTL 300; upload only
  paid/shipped (blocked statuses 409); oversized → 400 + delete; checksum
  `WHEN_REQUIRED`; vitest sequence non-concurrent; read 200 assertion.
- P3-1: `MANUAL_EVIDENCE_FILES_ENABLED=true` требует полный
  `S3_EVIDENCE_BUCKET`/S3 и bucket ≠ `S3_BUCKET`; fallback убран,
  env-тест.
- P3-3: runbook IAM `s3:DeleteObject`; delete error → объект остаётся,
  лог `{code:"evidence_delete_failed", order_id}` через app logger,
  orphan cleanup; HeadObject = `s3:GetObject`.
- Buyer deliver `[]`/`0`/`false` → 400; `isEmptyBody` + array guard.
- RED-harness: no-store wrapper снят на B1 base; authz guard — P1-2.
- Size 1198; PR #122.

## Осталось

- Review B2 не-автора (#122).
- D5: ссылки API-тестов в `docs/quality/threat-model.md` (owner QA).
- D1/D3/D4: property/e2e/browser — owner QA.
- A7a retention/erasure — owner OPEN; legal source/review — OPEN.
- AV scanner (S3 metadata writer) — внешний контур, не заявлен в PR.
- S3 presigner против реального bucket не проверен; API-тесты — fake
  storage; live smoke — preview/деплой (owner DevSecOps, до live).
- previewUrl содержит key в path (presigned by design); `evidenceRef`
  не хранится отдельно (только storage_key/sha256) — accepted residual.
- S3 head/delete внутри DB-tx и последовательные head: p95/lock residual,
  owner DevSecOps, до live smoke; AV TOCTOU — accepted residual.
- forcePathStyle/virtual-host — configurable, live Selectel smoke owner;
  checksum client-claim — accepted residual (ContentLength signed).

## Что не делать

- Не менять UI (C), 11, `openspec/specs/`, state/board/README.
- Не ослаблять B1 AC.
- Не мержить без review не-автора.

## Грабли

- Replay `delivered` возвращается до evidence/ack-валидации, но после
  transition-гейтов; unique `(order_id,to_status)` уронит tx при дубле.
- Evidence insert + delivery/order events — одна tx; CDEK не вызывается.
- `@fastify/rate-limit` store на каждый `app.rateLimit()`; ship/seller
  deliver/upload делят один `seller-lifecycle` limiter instance.
- Buyer ack schema — `BuyerAckScope` без `manual_delivery`; seller ack
  scope остаётся `manual_delivery`.
- S3 metadata keys lower-case; отсутствие `scan-status` = pending
  (fail-closed).
- Fake storage в тестах должен возвращать `scanStatus`; presigned PUT
  подписывает `ContentLength`; `S3_FORCE_PATH_STYLE` default false.

## Проверки

| Команда | Exit | Результат |
|---|---:|---|
| `pnpm verify` (DATABASE_URL_TEST) | 0 | api 442, shared 171, web 287 |
| lifecycle DB test | 0 | 19 passed + storage 1 |
| payments B6 targeted | 0 | 2 passed |
| `openspec validate 08 --strict` | 0 | valid |
| `pnpm check:i18n` | 0 | baseline 0 |
| `git diff --check main...HEAD` | 0 | clean |
| size additions | — | 1198 (all files in size.txt) |

## Открытые треды

- `#task-S5-1a-b2`: review B2.
- `#spec`: расхождений нет.
- Review: после PR.

## Doc change

- `docs/quality/threat-model.md`: API↔S3 boundary; new runbook
  `docs/stack/runbooks/manual-evidence-storage.md`; `.env.example`:
  `S3_EVIDENCE_BUCKET`, public-access-block/CORS, forcePathStyle, TTL 300.
  Legal/retention/AV/live smoke — OPEN.

## Read-back получателя

«Понял: … Делаю: … Не трогаю: …»
