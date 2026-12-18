# Review: PR #119 — 08 lifecycle runtime A2 (security/a11y, final)

> **Context:** `status: approved` · `updated: 2026-11-30` ·
> `owner: scrum-security-reviewer (не автор)` · `sprint: 5` ·
> `task: S5-1a` · `change: 08-order-lifecycle` · `tier: T2` ·
> `base: main@11886a4` · `head: task/S5-1a-a2-clean@be6665f` ·
> `previous: e8af803` ·
> links: [PR #119](https://github.com/seshmonke/localhand/pull/119) ·
> [brief](../sprints/5/tasks/S5-1a-a/brief.md) ·
> [report](../sprints/5/tasks/S5-1a-a/report.md) ·
> [handoff](../sprints/5/tasks/S5-1a-a/handoff.md) ·
> [evidence](../sprints/5/tasks/S5-1a-a/evidence/) ·
> [design](../../openspec/changes/archive/2026-12-18-08-order-lifecycle/design.md) ·
> [spec](../../openspec/specs/order-lifecycle/spec.md) ·
> [threat model](../../docs/quality/threat-model.md) ·
> [DoD](../../docs/quality/dod.md)

## Вердикт

**APPROVE.** P0 — 0, P1 — 0, **P2 — 0**, P3 — 4 (из них 2 process/docs).
Активной уязвимости нет: новых маршрутов и UI в PR нет, authz/IDOR/
rate-limit остаются задачей B. P3.1/P3.2/P3.3/P3.5/P3.6/P3.8 предыдущего
ревью закрыты guards/tests; P3.4 (S3/AV) осознанно вынесен в B; A2 threat
model/design обновлены. Полный `pnpm verify` на head `be6665f`: exit 0,
API 422, web 287, shared 170, i18n 4, 0 skipped, OpenSpec 11/11.

`gh pr checks 119`: `verify` pass; `review-gate` fail до label `reviewed` —
ожидаемое состояние до независимого APPROVE, не дефект кода.

## Закрытие P3 предыдущего ревью (e8af803)

| Пункт | Закрытие | Доказательство |
|---|---|---|
| P3.1 manual `canceled/failed` | Guard до provider-ветки: ship и seller deliver → `shipment_required` | `order-lifecycle.state.ts:93-95,152-154`; probe: canceled/failed → `ok:false`; тесты `order-lifecycle.state.test.ts` |
| P3.2 seller deliver без `seller_reported` | Manual seller deliver требует `status=seller_reported`; design обновлён | `order-lifecycle.state.ts:156-159`; тест seller_reported success, `manual` → `shipment_required`; `design.md` guard |
| P3.3 fail-open unknown evidence type | Явный allowlist track/handover; receipt/photo по флагу; unknown → `manual_evidence_invalid`, read false | `manual-evidence.files.ts:21-49`; probe unknown → `{allowed:false,code:"manual_evidence_invalid"}`; exhaustive test |
| P3.5 TRUNCATE без `_test` guard | `assertTestDatabase` в audit DB test | `order-lifecycle.audit.db.test.ts:8-19`; probe с `.../localhand` — exit 1, no tests/truncate |
| P3.6 нет retry/saveProviderResult тестов | Добавлены failed-key retry после shipped/delivered и race create→shipped/delivered | `payments.flow.db.test.ts:1267-1373`; 37/37 targeted DB tests exit 0; provider not called, payment failed, events 0 |
| P3.8 unknown action → seller deliver | Exhaustive switch + `assertNever` | `order-lifecycle.state.ts:178-190`; тест `unknown action` throws |
| P3.7 trace | PR #119, `task/S5-1a-a2-clean`, A1 `95298284`; final head `be6665f` подтверждён `gh pr view` | report/handoff/a2-clean-pr-body; остаётся docs-нюанс P3.4 ниже |
| P3.4 S3/AV gate | Не в A2: startup-gate private S3 + AV — B; A2 только allowlist/scan-state scaffold | `manual-evidence.files.ts:13-19`; report P3.4; threat model L4c |

## Остаточные P3 (не блокируют A2)

### P3.1 — manual `quoted` + track всё ещё проходит ship

Guard закрывает `canceled/failed`, но не `quoted`. Spec «Нет трека»
(`spec.md:52-57`) и design guard (`design.md:52`) требуют
`quoted → shipment_required` без оговорки о провайдере. Probe на head:

```json
{"quotedManualShip":{"ok":true,"outcome":"transition","toStatus":"shipped"}}
```

Сейчас не эксплуатируется: manual delivery создаётся только со статусом
`manual` (`saveManualTrack`), API-маршрутов lifecycle нет. При появлении
manual+quoted строки/будущего cancel-контура станет P2.

**Действие:** добавить `quoted` в общий guard ship до provider-ветки и
тест `manual("TRACK-1","quoted") → shipment_required`; закрыть до B.

### P3.2 — P3.4 S3/AV остаётся B, не A2

`MANUAL_EVIDENCE_FILES_ENABLED=true` сам по себе разрешает receipt/photo;
`canReadManualEvidence` доверяет `scanStatus="clean"` от caller. Нет
startup-проверки private bucket/AV и персистентного `scan_status`.
A2 default false и маршрутов нет — неактивно.

**Действие:** B: startup-gate private S3+AV, объект `pending`, GET только
после `clean`, infected → delete/manual review. Не считать AV закрытым.

### P3.3 — A2 code+tests 1031 > 1000, exception явно про A1

`git diff --numstat main...be6665f` по коду/тестам: **1031** additions,
8 deletions. `size-exception.md` фиксирует owner exception для A1 (1121)
и говорит, что A2 зависит от A1, но не называет размер A2. PR body
заявляет «inherits A1 size exception».

**Действие:** owner подтверждает, что exception покрывает A2 1031, либо
split/сокращение; артефакт обновить. Process, не security.

### P3.4 — trace/docs частично устарели

`report.md`/`handoff.md`/`a2-clean-pr-body.md` называют A2 initial
`e8af803`; final head — `be6665f`. Report-строка «Threat model: A1
implemented, API/UI pending» не отражает фактический `threat-model.md`
(A1/A2 implemented). PR body ссылается на `a2-clean-verify.txt` (1149
files), а final evidence — `a2-clean-verify-final.txt` (1145 на момент
генерации; наш прогон — 1150 tracked files, check:public pass).

**Действие:** обновить final head/evidence/threat-строку до merge или в
handoff; не security.

## Проверено без находок

- **Authz/IDOR/rate-limit:** новых ручек нет; `canTransition` — pure
  decision, не читает БД и не определяет актора. B обязан сохранить
  scoped-чтение buyer/seller, 404 до lock, роль от endpoint, buyer-ack
  из БД, 401/404/429/no-store. Активного обхода в A2 нет.
- **State transitions:** `paid→shipped` (manual track/CDEK
  in_transit/delivered), `shipped→delivered` (buyer только non-manual
  delivered; seller carrier delivered или manual seller_reported+track+
  evidence+acks), replay без события, delivered терминален, early/
  backward/created/manual canceled/failed отклоняются. 63 unit/property
  tests exit 0.
- **Audit/PII:** `RETURNING` в транзакции, unique `(order_id,to_status)`
  → 23505 и abort, reset→re-ship ровно одно событие; DTO без
  `actorUserId`/PII; новых логов нет; тестовые данные вымышленные.
  37 DB tests exit 0.
- **Files gate:** default false; track/handover доступны; receipt/photo
  при false → `manual_evidence_files_disabled`; unknown → invalid/deny;
  чтение файла только flag=true и clean; pending → quarantine, infected
  → delete/manual review. AV/S3 — scaffold, см. P3.2.
- **Paid gates/late webhook:** create/retry/saveProviderResult
  классифицируют shipped/delivered как `order_already_paid`; поздний
  webhook не меняет статус и не создаёт события; race create→shipped/
  delivered отменяет provider payment, failed row, events 0. Тесты
  зелёные.
- **A1 schema compatibility:** `0007` применена в полном verify; audit
  test мигрировал PG18; 422 API tests, 0 skipped.
- **Secrets/зависимости:** `.env.example` без секретов; `check:public`:
  1150 tracked files, no secrets/PII; package/lockfile не менялись;
  lockfile policy pass.
- **Prompt injection:** LLM-функций нет — N/A.
- **A11y:** UI в PR нет — N/A; C2/B обязаны сделать `<ol>/<time>`,
  `aria-disabled`+`aria-describedby`, фокус, контраст, axe.
- **No 11 / no new routes:** diff без `openspec/specs`, cancel/refund,
  route/server/app; change 11 не затронут.

## Команды и exit

Worktree ревьюера `<worktree>`, head `be6665f` (clean);
Node 26.13.1, pnpm 12.23.0; PG18 `localhand-db:5433`, тестовая БД
`localhand_a2_test`.

| Команда / проверка | Exit | Результат |
|---|---:|---|
| `git fetch origin task/S5-1a-a2-clean`; `gh pr view 119` | 0 | head `be6665f`, base `11886a4`; merge-base `11886a4` |
| `pnpm install --frozen-lockfile --prefer-offline` | 0 | lockfile policy pass |
| `pnpm --filter @localhand/api typecheck` | 0 | clean |
| targeted vitest (state/property/files/env) | 0 | 4 files / 63 tests |
| targeted vitest (audit DB + payments flow DB) | 0 | 2 files / 37 tests |
| `pnpm verify` с `DATABASE_URL_TEST=localhand_a2_test` | 0 | API 422, web 287, shared 170, i18n 4, 0 skipped; OpenSpec 11/11; check:public 1150; diff-check 0 |
| `gh pr checks 119` | 1 | `verify` pass; `review-gate` fail (ожидаемо до label `reviewed`) |
| `_test` guard probe (`DATABASE_URL_TEST=.../localhand`) | 1 | refuse `_test` guard, no tests/truncate — ожидаемо |
| tsx probes: canceled/failed, seller_reported, unknown type/action, quoted | 0 | closures подтверждены; `quoted` manual ship → transition (P3.1) |
| `git diff --check main...be6665f` | 0 | clean |
| `git diff --name-only ... | grep routes/deps` | 0 | новых routes/package/lockfile нет |

## Остаточный риск / owner

- Manual delivery seller-managed: evidence/ack не fraud-гарантия (L4);
  подделка квитанции/фото/трека и ложное подтверждение остаются;
  dispute/return — change 11.
- Private S3/AV/retention/erasure и legal source — owner/legal OPEN;
  B не включает files до готовности контура (P3.2).
- Authz/IDOR/rate-limit/no-store/evidence scoping — B; до B активного
  lifecycle-маршрута нет.
- A1 P3, не закрытые A2: retention/erasure, human-readable storage key,
  DB check `seller_reported` без track, OrderSummary status↔timestamps,
  C2 copy. Долг с owner/сроком.
- Alert/RUM/SLO — owner exception до Q1.0–Q1.6; SLO-дизайн есть.

## Эскалация

Активной уязвимости нет, P0/P1/P2 нет. Немедленная эскалация
оркестратору не требуется. **APPROVE** для merge A2; P3.1 (`quoted`)
закрыть до подключения lifecycle-маршрутов в B, P3.2 — до включения
files, P3.3/P3.4 — в ближайший debt/owner-слот. После независимого
ревью поставить label `reviewed`.
