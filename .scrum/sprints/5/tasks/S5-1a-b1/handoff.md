# Handoff: Task S5-1a-b1 — lifecycle API core (B1)

> **Context:** `status: done` · `updated: 2026-11-30` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-1a-b1` · `change: 08-order-lifecycle` ·
> links: [brief](brief.md) · [report](report.md) · [evidence](evidence/)

## Сделано

- Worktree `<worktree>`, ветка `task/S5-1a-b1-api` от `main 6c063c0`.
- PR **#121** (base head `56e42d8`); review-fix commit — SHA возвращён
  координатору. Push не выполнялся (среда запрещает), оркестратор пушит.
- Старая ветка `task/S5-1a-b-api` не удалена (B2-референс).
- B1 API: `POST /seller/orders/:id/ship`, `POST /orders/:id/deliver`,
  `POST /seller/orders/:id/deliver`, `GET .../events` buyer/seller.
- Одна tx: advisory lock `order:{id}` → `FOR UPDATE order` → manual
  delivery status/event + order status/event; replay 200 без события.
- Body проверяется до replay: CDEK `{trackNumber}` → 400, manual
  mismatch → 400.
- Rate: ship + seller deliver — один bucket `seller-lifecycle` 30;
  buyer confirm 10; events 60; keyGenerator с fallback.
- Evidence: [evidence/](evidence/).

## Trace mapping (не закрывать целиком)

| Task | B1 PR #121 | Остаток |
|---|---|---|
| B1 RED | API/DB RED/GREEN | — |
| B2 ship manual/CDEK | да | — |
| B2a manual ship tx | да (`seller_reported`) | — |
| B3 deliver | buyer core + seller CDEK | seller manual evidence/ack — B2 |
| B4 events API | да | — |
| B5 errors/rate/no-store/logs | API core + rate/body/logs/no-store | binary cookie — B2 |
| B3a manual deliver | нет | B2 (`markManualDelivered`) |
| B4a ack/upload/read | нет | B2 |
| B4b seller_reported edge | частично: ship без evidence | manual delivered/evidence — B2 |
| B6 payments | нет | B2 verification (A2-код в main) |
| C UI / D tests | нет | C/D |

## Review fixes

- Security P2-1: advisory lock в `ship`; pg_locks regression, 2×ship,
  ship+deliver, 404-до-lock.
- Security P3-1: delivery `FOR UPDATE` в deliver; lock order
  advisory→order→delivery, без deadlock-теста достаточно concurrency.
- Security P3-2: rate keyGenerator fallback `anonymous`; битая/без cookie
  401 (31 запросов), не 500/429.
- Scrum P2-1: source-read убран из module scope; RED поведенческий
  (404 вместо 401/400/200), `evidence/red.txt`.
- Scrum P2-2: общий bucket ship/deliver; mixed test.
- Scrum P3-1: replay body-check; тест CDEK shipped + body → 400.
- Scrum P1: AC-проверки восстановлены (manual track/shippedAt, canceled/
  failed 409, buyer manual 409, buyer order_not_shipped, status в 409,
  event/status после 429, deliveredAt).
- Scrum P2-1: body-check после transition-гейтов; no delivery/manual no
  track/canceled + body → 409; manual mismatch → 400.
- Scrum P3-1: lock poll до pg_locks waiter с timeout, unlock/release в finally.
- Scrum P2-2: CI flake CheckoutPage:374 локально 0; web 287/287,
  verify 0; перегон CI — оркестратор.
- Scrum P3-4: no-store 200/401/404/409/413 проверяется wrapper-helper `call`
  на каждом lifecycle-ответе (реальные assertions, не имена тестов); 404-до-lock, payment_pending и
  seller `order_not_shipped` восстановлены. В B2 только binary cookie
  и max 50 (contract A1). Events max 2 по DB invariant.

## Остаточные риски / owner

- Rate limit in-memory, один API-процесс; запросы без сессии не
  лимитируются (401 до 429 by design) — threat model 08, P3.
- Metrics `order_lifecycle_transition_total/error_total/latency` **не
  реализованы**: metrics util в repo нет. Owner D5/DevSecOps, срок —
  close 08. Не считать сделанным.
- Self-purchase authz — pre-existing D1; роль фиксируется endpoint,
  отдельный тест в D1.
- Manual evidence/ack/S3/B6 — B2; не заявлять закрытыми.
- A7a retention/erasure — owner OPEN.

## Что в B2

- `POST /orders/:id/acknowledge` (3 scopes, idempotent).
- `POST /seller/orders/:id/manual-evidence/upload-url`,
  `GET .../manual-evidence` buyer/seller, signed URL TTL, 404 foreign.
- S3 settings/storage/presigner, shared `ManualEvidenceRead` DTO.
- Seller manual deliver evidence/ack + `markManualDelivered`
  (`seller_reported→delivered`), 409-коды evidence/ack.
- B3a/B4a/B4b/B6 verification и evidence-ссылки.
- База: merge B1; референс — `task/S5-1a-b-api`.

## Что не делать

- Не добавлять ack/evidence/S3 в B1.
- Не менять UI (C), 11, `openspec/specs/`, state/board/README.
- Не мержить без review не-автора.

## Грабли

- Replay проверяется после body-check; unique `(order_id,to_status)`
  иначе уронит tx.
- `@fastify/rate-limit` создаёт store на каждый `app.rateLimit()`;
  общий bucket — один preHandler instance.
- Manual delivery status/event пишет только `shipment.service` в tx
  lifecycle; CDEK не вызывается.
- 401 до rate-limit; keyGenerator — `user.id`/fallback, без IP.
- `order_items` обязателен для `OrderSummary` (min 1) в фикстурах.

## Проверки

| Команда | Exit | Результат |
|---|---:|---|
| `pnpm verify` (DATABASE_URL_TEST) | 0 | api 435, shared 170, web 287 |
| lifecycle core DB test | 0 | 13 passed |
| `openspec validate 08 --strict` | 0 | valid |
| `pnpm check:i18n` | 0 | baseline 0 |
| `git diff --check main...HEAD` | 0 | clean |
| size additions | — | 1192 |

## Открытые треды

- `#task-S5-1a-b1`: review B1.
- `#spec`: расхождений нет.
- Review: security/scrum fixes внесены, нужен re-review.

## Doc change

- `docs/quality/threat-model.md`: 08 residual rate/metrics/self-purchase.

## Read-back получателя

«Понял: … Делаю: … Не трогаю: …»
