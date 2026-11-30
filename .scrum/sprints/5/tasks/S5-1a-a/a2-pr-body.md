## Summary

A2 runtime v2 on top of fixed A1 (`task/S5-1a-a1-core`, PR #116):
state machine, files gate, audit helper, payments gates. No API routes/UI.

## Base

- A1 PR: #116 (fixed base; security P2, text gate, P3, size exception).
- Runtime commit: `9cc4604` (cherry-pick of old A2 `88a15d2`); old
  `task/S5-1a-a2-runtime` not used.
- A2v2 head: see PR #117.

## Checks

- `pnpm verify`: exit 0; API **417** (48 files), web 287, shared 170,
  i18n 4, **0 skipped**; A1 was 398. `416` was the old A2.
- `openspec validate 08-order-lifecycle --strict`: valid.
- `pnpm check:i18n`: baseline 0.
- Migration/audit/payments DB tests green in full `pnpm verify`.
- Evidence: `.scrum/sprints/5/tasks/S5-1a-a/evidence/a2v2-verify.txt`.

## Scope

- A4 state machine/property, A5 audit `RETURNING`/abort, A2b files gate
  (`MANUAL_EVIDENCE_FILES_ENABLED=false` + AV scaffold), A6 payments
  `isPaidOrderStatus` + late webhook.
- Inherits A1 size exception (1121 code+tests, owner 30.11.2026) and
  rollback note (additive schema, enum values not removed, A7/D6).
- Inherits A1 text decision: lifecycle copy deferred to C2; no new `ru.ts`
  strings in A1/A2.
- Threat model 08 status updated (A1 implemented; API/UI pending; D5 owner).
