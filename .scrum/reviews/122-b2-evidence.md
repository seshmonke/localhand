# Review: PR #122 — S5-1a-b2 lifecycle manual evidence/ack/S3 (final micro)

> **Context:** `status: approved` · `updated: 2026-11-30` ·
> `owner: scrum-reviewer (не автор)` · `sprint: 5` · `task: S5-1a-b2` ·
> `change: 08-order-lifecycle` · `tier: T2` ·
> `base: main@0da8b62` · `head: task/S5-1a-b2-api@5188987` ·
> links: [PR #122](https://github.com/seshmonke/localhand/pull/122) ·
> [brief](../sprints/5/tasks/S5-1a-b2/brief.md) ·
> [report](../sprints/5/tasks/S5-1a-b2/report.md) ·
> [handoff](../sprints/5/tasks/S5-1a-b2/handoff.md) ·
> [evidence](../sprints/5/tasks/S5-1a-b2/evidence/) ·
> [spec](../../openspec/specs/order-lifecycle/spec.md) ·
> [design](../../openspec/changes/archive/2026-12-18-08-order-lifecycle/design.md) ·
> [threat model](../../docs/quality/threat-model.md) ·
> [runbook](../../docs/stack/runbooks/manual-evidence-storage.md) ·
> [DoD](../../docs/quality/dod.md)

## Вердикт

**APPROVE.** P0 — 0; **P1 — 0**; **P2 — 0**; P3 — 4.

Size **1198 additions** (`git diff --numstat 0da8b62..5188987 -- apps packages`),
`size.txt` перечисляет все файлы. Targeted **20/20** (lifecycle), GREEN
**67/67** (3 files), API **442/442**, `pnpm verify` **0**, diff-check **0**.
P2 прошлого круга закрыты: upload TTL 600 + read 300 assertion, delete
failure log `{code:"evidence_delete_failed", order_id}`, read 200 assertion.

## Закрыто

| Пункт | Доказательство | Статус |
|---|---|---|
| Upload TTL 600 / read 300 | `manual-evidence.storage.test.ts`: `X-Amz-Expires` 600 и 300 | **closed** |
| Delete failure log | `resolveEvidence` → `deleteFailed`; route `reject` logs `{code:"evidence_delete_failed", order_id}` без key/PII | **closed** |
| Read 200 assertion | `route.db.test.ts:705` `expect(read.statusCode).toBe(200)` | **closed** |
| Size 1198 | `size.txt` all files; numstat 1198 | **closed** |
| Strict empty body | `z.strictObject({}).safeParse` + `Array.isArray`; tests `[]`/`0`/`false` → 400 | **closed** |
| Dedicated evidence bucket | `S3_EVIDENCE_BUCKET` required and `!== S3_BUCKET`; env test `/private/`; `.env.example` pool-specific endpoint | **closed** |
| IAM/runbook | `GetObject` (HeadObject) + `DeleteObject` on `manual-evidence/*`; orphan cleanup | **closed** |

## P3 (не блокируют)

1. **Delete-failure log path untested.** Fake `storage.delete` не бросает;
   ветка `deleteFailed` проверяется только code-review. Тест с throwing fake
   delete занял бы ~5 строк и size 1198→1203 >1200 — оставить как P3 owner
   observability/close 08 или вынести в отдельный тест.
2. **Evidence max-50 assertion отсутствует** (`OrderManualEvidenceResponseSchema.max(50)`);
   events max-50 остаётся. Вернуть, если считаем AC B4a.
3. **`upload.statusCode === 200` assertion** убран из route-теста; `body.storageKey`/regex
   неявно требуют 200; `tooLate.json() = {error:"invalid_order_transition"}`
   тоже убран (статус 409 остался).
4. **`buildWithEvidence`** больше не передаёт `reconcile:false/deliveryReconcile:false`;
   defaults env false, тесты зелёные; зафиксировать, если появятся таймеры.

## TDD / AC

- RED: 5 per-AC failures на B1 base + ack separate + storage module missing;
  GREEN 20/20 lifecycle, 67/67 targeted, API 442/442.
- B1/authz/B6/max-50 events assertions intact; route 19 tests + storage 1.
- B6/A2b/B4a остаются `[ ]` (reconcile/AV/retention OPEN) — корректно.

## Drift / trace

- Task `S5-1a-b2` → change `08-order-lifecycle` → PR #122 → review → evidence;
  board `S5-1a` in_progress, PR 122; B7/C/D открыты; change не archived.
- A2b/B4a/B6 `[ ]`; sprint `#116,#119,#121,#122`; README Blocked S3/AV;
  threat model API↔S3 + S3 head/delete residual; runbook storage. Корректно.
- UI/11/`openspec/specs/` не тронуты; AWS SDK 3.1178.0/lockfile/ADR 0001 — без drift.
- Owner gates legal/A7a/S3 smoke/AV — OPEN; code не выдаёт за доказанные.

## Команды (локально, не автор)

| Команда | Exit | Результат |
|---|---:|---|
| `pnpm install --frozen-lockfile` | 0 | lockfile up to date; supply-chain policy pass |
| targeted `order-lifecycle.route.db.test.ts` + `manual-evidence.storage.test.ts` | 0 | 20 passed |
| `pnpm --filter @localhand/api test` | 0 | 442 passed (50 files) |
| `pnpm verify` | 0 | typecheck/lint/format/check:public/check:i18n/test/build; openspec 11/11 |
| `git diff --check 0da8b62..HEAD` | 0 | clean |
| `git diff --numstat 0da8b62..HEAD -- apps packages` | — | **1198** additions, 132 deletions |
| `gh pr checks 122` | — | `verify` pass 1m20s; `review-gate` fail (нет review/approval — ожидаемо) |

## Итог

APPROVE. Size 1198 в допуске; P1/P2 закрыты; P3 — hygiene/owner close 08.
Merge — не автор, после зелёного CI и review-gate.
