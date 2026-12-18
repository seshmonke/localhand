# Review: PR #116 — 08 lifecycle foundation (A1, security/a11y), re-review

> **Context:** `status: approved` · `updated: 2026-11-30` ·
> `owner: scrum-security-reviewer (не автор)` · `sprint: 5` ·
> `task: S5-1a` · `change: 08-order-lifecycle` · `tier: T2` ·
> `base: main@b82fa99` · `head: task/S5-1a-a1-core@8e09842` ·
> `previous: 7e0741e` ·
> links: [PR #116](https://github.com/seshmonke/localhand/pull/116) ·
> [task brief](../sprints/5/tasks/S5-1a-a/brief.md) ·
> [task report](../sprints/5/tasks/S5-1a-a/report.md) ·
> [handoff](../sprints/5/tasks/S5-1a-a/handoff.md) ·
> [evidence](../sprints/5/tasks/S5-1a-a/evidence/) ·
> [design](../../openspec/changes/archive/2026-12-18-08-order-lifecycle/design.md) ·
> [spec](../../openspec/specs/order-lifecycle/spec.md) ·
> [threat model](../../docs/quality/threat-model.md) ·
> [DoD](../../docs/quality/dod.md)

## Вердикт

**APPROVE.** P0 — 0, P1 — 0, **P2 — 0**, P3 — 7.
P2.1/P2.2 предыдущего ревью закрыты; новых security-блокеров нет.
Активной уязвимости нет: API-маршрутов lifecycle в PR нет, authz/
IDOR/rate-limit — B. P3 — долг с owner/сроком, не блокируют merge A1.

PR — A1 foundation: schema/`0007`, shared contracts, read-path timestamps,
compile-only web fallback, task/evidence, threat-model status. A2v2
(`task/S5-1a-a2-runtime-v2`, PR #117) стоит на `8e09842`; typecheck и
targeted runtime-тесты прошли. `gh pr checks 116`: `verify` pass,
`review-gate` fail — ожидаемо до label `reviewed`/APPROVE.

## Закрытие P2 (re-review 8e09842)

| Пункт | Закрытие | Доказательство |
|---|---|---|
| P2.1 `storage_key` не ограничен private-S3 | `ManualEvidenceSchema.superRefine`: track/handover → `storageKey=null`; receipt/photo → required, `manual-evidence/{orderId}/{file}`, нет `://`/`..`. DB CHECK то же + привязка к `order_id`. | См. probes ниже: public URL, `../`, foreign order, track/handover with key → 23514; correct prefix и track без key → accepted. Contract probe: `trackWithKey=false`, `receiptNoKey=false`, `receiptGood=true`. |
| P2.2 presigned URL допускал `http://` | Production schema только `https:`; `http://localhost`/`127.0.0.1` только non-production; public `http://s3.example` отклонён. | Contract probe: `prodHttp=false`, `prodHttps=true`, `devLocalhost=true`, `devPublicHttp=false`, `testLocalhost=true`. |
| P3.2 event DTO cross-field | `OrderStatusEventSchema.superRefine` принимает только `paid→shipped`/`shipped→delivered`. | `invalidEvent=false`; contract tests. |
| P3.6 task/evidence trace | brief/report/handoff/evidence добавлены в PR. | `.scrum/sprints/5/tasks/S5-1a-a/`; `pnpm verify`/DB tests. |
| A2v2 rebranch | `task/S5-1a-a2-runtime-v2` merge-base = `8e09842`; не старый A2. | `git merge-base`; typecheck 0; 17/17 targeted tests. |

## Остаточные P3 (owner/срок)

### P3.1 — DB не требует track для manual `seller_reported`

`order_deliveries_seller_reported_provider_check` проверяет только
`provider='manual'`; probe: manual delivery `seller_reported` с
`track_number NULL` — **принят**. Design: ship требует manual track.
App state machine A2v2 проверяет track, DB-инвариант — нет.
**Действие:** CHECK `status <> 'seller_reported' OR (provider='manual'
AND track_number IS NOT NULL)`; negative DB-тест. Не блокирует A1:
маршрутов ship/deliver в PR нет.

### P3.2 — `OrderSummarySchema` не проверяет status↔timestamps

Event-часть закрыта, но `OrderSummarySchema` принимает
`status:"shipped", shippedAt:null, deliveredAt:null` и
`status:"delivered"` с `null` временами (probe:
`summaryShippedNull=true`). DB CHECK отклонит такую строку, контракт —
нет. **Действие:** `.superRefine`: `shipped` требует `shippedAt`,
`delivered` — оба времени; тест. Defense-in-depth L3/L12.

### P3.3 — `isPaidOrderStatus` не подключён в A1

В A1 helper есть, но `apps/api/src/payments/payments.service.ts:88,212,526`
всё ещё `status === "paid"`; A2v2 переводит эти три места на helper и
добавляет late-webhook тест. В A1 нет маршрутов, создающих
`shipped/delivered`, поэтому активного обхода оплаты нет; PR #116 не
закрывает A6. **Действие:** A2v2 (#117) — до B-маршрутов; добавить
grep/тест-инвариант для payments create/retry/saveProviderResult.
Delivery-гейт `orderStatus !== "paid"` намеренно не трогаем.

### P3.4 — Migration test не покрывает seller_reported/time-order

Новый тест проверяет evidence/ack (storageKey, prefix, traversal, public
URL, party/scope/hash, unique) — это закрыто. Не проверены:
`order_deliveries_seller_reported_provider_check` и
`orders_lifecycle_time_order_check` (`shipped_at <= delivered_at`);
ревьюер проверил вручную. **Действие:** добавить negative DB-тесты.

### P3.5 — Retention/erasure: поля есть, политики/ограничений нет

`retention_until`/`deleted_at` nullable, без default/CHECK;
`order_status_events`/ack/evidence каскадятся при удалении заказа, а
`actor_user_id` — RESTRICT. Design: срок/анонимизация — owner/legal OPEN
(A7a), удаление PII не должно удалять audit. Residual risk: удаление
пользователя с аудитом блокируется, удаление заказа удаляет аудит.
**Действие:** owner/legal фиксирует срок/erasure/runbook до prod;
`retention_until >= created_at` при появлении политики; orphan S3 test.

### P3.6 — Compile fallback статусов может ввести в заблуждение до C2

`orderStatusKey("shipped"|"delivered")` → `"order.status.paid"`,
`orderStatusLabel` → «Оплачен»; `deliveryStatusLabel("seller_reported")`
→ «Ручной трек». A1 read path (`orders.route.db.test.ts`) уже возвращает
`shipped`/`delivered` из GET, т.е. комментарий «no API returns those
statuses yet» неточен; в A1 нет легального writer'а, но manual DB/ops или
B-before-C может показать неверный статус. **Действие:** C2 copy до
пользовательских lifecycle-действий; добавить gate/merge-order тест,
что B не деплоится без C2; поправить комментарий. Не блокирует A1.

### P3.7 — Key pattern допускает human-readable имена; PII/randomness не проверяются

`MANUAL_EVIDENCE_STORAGE_KEY_PATTERN` разрешает `manual-evidence/7/ivan.png`;
DB/contract не могут отличить PII от random. Design: server derives random
key, no PII. **Действие:** B генерирует ключ server-side (`uuid`), не
принимает `storageKey` из deliver-body как authoritative; тест, что
upload-url key не содержит пользовательских данных. Residual, не A1.

## Проверено без находок

- **DB status/timestamps:** `0007` applied on PG18; existing `paid` order
  survives; timestamps/checks; enum values; no DML/backfill. Probe:
  `delivered` с `shipped_at > delivered_at` → 23514; duplicate event →
  23505; invalid pair → 23514; user delete with event → 23503; order
  cascade events/evidence/ack → 0/0/0.
- **Evidence/ack constraints:** public URL/traversal/foreign order/track
  with key/embedded `..` → 23514; correct receipt key and track without
  key → accepted; ack party/scope/hash/unique tested.
- **PII:** new tables have no phone/address/comment/IP/UA; event DTO only
  `fromStatus/toStatus/actorRole/occurredAt` and strips `actorUserId`/
  `track`; errors code-only; test data fictional. `check:public`: 1142
  files, no secrets/PII patterns.
- **Boundary validation:** `AcknowledgeOrderBodySchema` and
  `ManualEvidenceUploadRequestSchema` strict; content-type allowlist;
  size ≤ 10 MiB; sha256 64 hex; NUL reject. `ManualEvidenceSchema` now
  rejects missing file key for receipt/photo and key for track/handover.
- **Authz/IDOR/rate limit:** no new routes/handlers in PR; existing
  orders route authz tests unchanged. B must test 401/404/429/no-store.
- **Files gate/AV/paid gates:** A1 has no route/gate; A2v2 #117 has
  `MANUAL_EVIDENCE_FILES_ENABLED=false` and `isPaidOrderStatus`; typecheck
  + targeted tests pass. Not part of #116.
- **A11y:** no new interactive components; only text fallback labels.
  C2 must add `<ol>/<time>`, `aria-disabled` + `aria-describedby`,
  409-refetch and axe 320/1440 light/dark.
- **Supply chain:** no dependency/lockfile changes; offline install
  lockfile policy pass.
- **Prompt injection:** LLM-функций нет — N/A.

## Команды и exit

Временный worktree ревьюера, detached `8e09842`; Node 26.13.1, pnpm
12.23.0; PG18 (`localhand-db`, 5433).

| Команда / проверка | Exit | Результат |
|---|---:|---|
| `git fetch origin task/S5-1a-a1-core` | 0 | head `8e09842` |
| `pnpm install --offline --frozen-lockfile` | 0 | lockfile policy pass |
| `pnpm verify` | 0 | typecheck/lint/format/check:public/check:i18n/tests/build; OpenSpec 11/11; API 398 (без DB env — 225 pass/173 skip), web 287, shared 170, i18n 4 |
| `DATABASE_URL_TEST=… pnpm --filter @localhand/api test` | 0 | API 44 files / **398 tests** |
| `DATABASE_URL_TEST=… vitest run order-lifecycle.migration.db.test.ts orders.route.db.test.ts` | 0 | 2 files / **16 tests** |
| `pnpm --filter @localhand/api db:generate` | 0 | “No schema changes” |
| `git diff --check main...8e09842` | **2** | только trailing whitespace в `.scrum/.../evidence/*.txt`; код чист |
| `gh pr checks 116` | 1 | `verify` pass; `review-gate` fail (ожидаемо до APPROVE/label) |
| psql probes (storage key/ack/FK) | — | public URL/traversal/foreign/track key → 23514; correct key → accepted; track no key → accepted; manual seller_reported без track → accepted (P3.1) |
| A2v2 `pnpm typecheck`; targeted tests | 0 | typecheck pass; state/property/files/audit 17/17 |

## Остаточный риск / owner

- Manual delivery seller-managed; evidence/ack не fraud-гарантия (L4):
  подделка квитанции/фото/трека и ложное подтверждение остаются;
  dispute — отдельный cancel/refund change.
- Legal/ToS/return policy и retention/erasure — owner/legal OPEN;
  A7a не закрыт.
- A2v2 files gate/AV и A6 paid gates — вне #116; не считать A2b/A6
  выполненными по этому PR.
- Alert/RUM/SLO — owner exception до Q1.0–Q1.6; SLO-дизайн в design
  есть, field RUM — до публичного запуска.
- Process: code+tests по `git diff --numstat main...head` ≈ **1100**
  additions (>1000); `size.txt` в evidence описывает старые коммиты.
  Нужен owner-approved exception/split либо обновлённый size-evidence;
  это process P3, не security-блокер.

## Эскалация

Активной уязвимости нет: lifecycle-маршрутов в PR нет. P2 предыдущего
ревью закрыты; P3 — с owner/сроком. APPROVE для merge A1; A2v2 (#117) —
следующим в stack до B.
