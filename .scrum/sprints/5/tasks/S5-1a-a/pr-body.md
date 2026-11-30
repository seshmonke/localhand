## Summary

A1 lifecycle foundation: schema `0007`, shared order/delivery contracts,
read-path timestamps, compile-only web mapping, security P2 #116.

## Checks

- `pnpm verify`: exit 0; API **398** (44 files; 397 before the added read-path
  characterization), web 287, shared 170, i18n 4, **0 skipped**. Old A2 was
  416, not this PR.
- `openspec validate 08-order-lifecycle --strict`: valid.
- `pnpm check:i18n`: baseline 0.
- `DATABASE_URL_TEST=… vitest run order-lifecycle.migration.db.test.ts
  orders.route.db.test.ts`: 16/16.
- Evidence: A1-specific logs in this PR:
  `.scrum/sprints/5/tasks/S5-1a-a/evidence/a1-verify-final.txt`,
  `a1-readpath-migration.txt`, `size-a1.txt`, `security-p2-*.txt`.
- Task docs/evidence are in this PR (`.scrum/sprints/5/tasks/S5-1a-a/`).
- **Size: 1121 code+tests; owner-approved exception 30.11.2026** —
  [size-exception.md](.scrum/sprints/5/tasks/S5-1a-a/size-exception.md).
  A2v2 PR #117 depends on A1.

## Security P2 #116

- `ManualEvidenceSchema.superRefine`: track/handover_code → `storageKey=null`;
  receipt/photo → required `manual-evidence/{orderId}/{file}`, no `://`, no `..`.
- DB CHECK: same split; receipt/photo prefix binds `order_id` via concatenation,
  regex, `position('://')=0`, `position('..')=0`.
- Presigned upload URL: production `https:` only; `http://localhost`/
  `127.0.0.1` only non-production; `http://s3.example` rejected.
- Probes: public URL, `../`, foreign order prefix, track with storageKey.
- A2 rebranched from fixed A1 as `task/S5-1a-a2-runtime-v2` (PR #117); old
  A2 not used.

## Text

`Text: No text change in A1 — shipped/delivered/seller_reported copy deferred
to C2 Copywriter review + slop/motif.` A1 keeps only compile fallback
(paid/manual) with characterization tests; no new `ru.ts` keys.

## Rollback / threat

- Additive `0007`; enum values not removed; A7/D6 down SQL/runbook.
  See `.scrum/sprints/5/tasks/S5-1a-a/rollback-note.md`.
- `docs/quality/threat-model.md` 08 status updated: A1 implemented, API/UI
  pending; D5 owner QA adds API/UI test links after B/C.

## P3

- event DTO cross-field refine (`paid→shipped`/`shipped→delivered`).
- full error-code list test.
- migration evidence/ack constraint probes.
