## Summary

A2 runtime clean on top of fixed A1 (`task/S5-1a-a1-core`, PR #116):
state machine, files gate, audit helper, payments gates. No API routes/UI.

## Base

- A1 PR: #116 merged at head `95298284` (security P2, text gate, P3, size exception).
- Size: A2 clean **1031** code+tests; owner tolerance 1000±200 (800–1200),
  A1 1121. Link: `.scrum/sprints/5/tasks/S5-1a-a/size-exception.md`.
- Runtime commit: clean cherry-pick of old A2; old
  `task/S5-1a-a2-runtime` not used.
- A2 clean initial commit: `e8af803`; final head see PR #119.

## Checks

- `pnpm verify`: exit 0; API **422** (48 files), web 287, shared 170,
  i18n 4, **0 skipped**; tracked 1150; A1 was 398. `416` was the old A2.
- Final verify: `.scrum/sprints/5/tasks/S5-1a-a/evidence/a2-clean-verify-final.txt`
  (API 422, 0 skipped).
- `openspec validate 08-order-lifecycle --strict`: valid.
- `pnpm check:i18n`: baseline 0.
- Migration/audit/payments DB tests green in full `pnpm verify`.
- Evidence: `.scrum/sprints/5/tasks/S5-1a-a/evidence/a2-clean-verify-final.txt`.

## Scope

- A4 state machine/property, A5 audit `RETURNING`/abort, A2b files gate
  (`MANUAL_EVIDENCE_FILES_ENABLED=false` + AV scaffold), A6 payments
  `isPaidOrderStatus` + late webhook.
- Inherits A1 size exception (1121 code+tests, owner 30.11.2026) and
  rollback note (additive schema, enum values not removed, A7/D6).
- Inherits A1 text decision: lifecycle copy deferred to C2; no new `ru.ts`
  strings in A1/A2.
- Threat model 08 status updated (A1/A2 implemented; API/UI pending; D5 owner).

## P1/P3 closure

- RED restored: `red-state.txt`, `red-audit.txt`, `red-payments.txt`, `red-guards.txt`.
- A6 retryFailedPlan/saveProviderResult shipped/delivered → 409, provider
  not called, payment failed, status/events unchanged; race create→shipped.
- P3.1 canceled/failed manual → 409; P3.2 seller deliver requires
  `seller_reported`; P3.3 unknown type deny; P3.8 unknown action assertNever;
  P3.5 `_test` guard; P3.6 tests; P3.4 S3/AV gate is B; P3.7 trace
  #119/a2-clean/e8af803/A1 95298284.

## Text

`Text: No text change in A2` — lifecycle copy remains in C2.
