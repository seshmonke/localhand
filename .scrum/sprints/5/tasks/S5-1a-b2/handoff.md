# Handoff: Task S5-1a-b2 — lifecycle manual evidence/ack/S3 (B2)

> **Context:** `status: done` · `updated: 2026-11-30` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-1a-b2` · `change: 08-order-lifecycle` ·
> links: [brief](brief.md) · [report](report.md) · [evidence](evidence/)

## Сделано

- Worktree `<worktree>`, ветка `task/S5-1a-b2-api` от `main 0da8b62`;
  commit — HEAD (SHA возвращён координатору). Push не выполнялся.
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
- B1 тесты не ослаблены; добавлены binary cookie 401 и events contract
  cap 50, B6 evidence.
- Evidence: [evidence/](evidence/).

## Осталось

- Review B2 не-автора.
- D5: ссылки API-тестов в `docs/quality/threat-model.md` (owner QA).
- D1/D3/D4: property/e2e/browser — owner QA.
- A7a retention/erasure — owner OPEN; legal source/review — OPEN.
- AV scanner (S3 metadata writer) — внешний контур, не заявлен в PR.
- S3 presigner против реального bucket не проверен; API-тесты — fake
  storage; live smoke — preview/деплой.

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
- S3 metadata keys lower-case; отсутствие `scan-status` = pending
  (fail-closed).
- Fake storage в тестах должен возвращать `scanStatus`.

## Проверки

| Команда | Exit | Результат |
|---|---:|---|
| `pnpm verify` (DATABASE_URL_TEST) | 0 | api 438, shared 171, web 287 |
| lifecycle DB test | 0 | 16 passed |
| payments B6 targeted | 0 | 2 passed |
| `openspec validate 08 --strict` | 0 | valid |
| `pnpm check:i18n` | 0 | baseline 0 |
| `git diff --check main...HEAD` | 0 | clean |
| size additions | — | 1062 |

## Открытые треды

- `#task-S5-1a-b2`: review B2.
- `#spec`: расхождений нет.
- Review: после PR.

## Doc change

- `No doc change: B2 реализует спеку 08; threat model 08 residual уже
  содержит rate/metrics/self-purchase; legal/retention остаются OPEN.`

## Read-back получателя

«Понял: … Делаю: … Не трогаю: …»
