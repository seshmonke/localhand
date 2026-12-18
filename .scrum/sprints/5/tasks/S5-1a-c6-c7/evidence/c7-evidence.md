# C7 — C-evidence (C1/C4/C5/C6) + verify/preview links

- Task: S5-1a-c6-c7 (change `08-order-lifecycle`, C7).
- Date: 2026-12-18.
- Branch: `task/S5-1a-c6-c7-a11y` (base `origin/main 09adefb`, head `5ca0d61`).
- Worker did not commit/push/PR/merge; orchestrator commit `5ca0d61`
  contains the changes; no CI/prod claim.

## PR C evidence (existing merged slices + this task)

| Slice | Status | Report / audit | PR / commit | Evidence summary |
| --- | --- | --- | --- | --- |
| C1 RED web coverage | done, merged | [report](../../S5-1a-c1/report.md), [audit](../../S5-1a-c1/evidence/c1-audit.md), [coverage matrix](../../S5-1a-c1/evidence/c1-coverage-matrix.md) | PR #169, `dd45ab5` | 9 negative controls (`nc-01`…`nc-09`), 239 targeted web tests, verify exit 0, 721 additions; history `<ol>/<time>/aria-live`, 409 refetch, pay-button/payment states covered |
| C4 seller actions / ack | done, merged | [report](../../S5-1a-c4/report.md), [audit](../../S5-1a-c4/evidence/c4-audit.md), [copy review](../../S5-1a-c4/evidence/copy-review-request.md) | PR #167, `cbb566c` | seller ack wording `2026-12-18-seller-ack` + hash, `aria-disabled`/`aria-describedby` hints, read-only delivery after shipped, seller history; C4 audit no gaps; copy review APPROVE |
| C5 statuses / payment cards / 429 / keys | done, merged | [report](../../S5-1a-c5/report.md), [audit](../../S5-1a-c5/evidence/audit-c5.md) | PR #162, `7ba2028` | buyer/seller payment read 429 hint + retry, statuses shipped/delivered + «Оплачен» fallback, pay button only `new`, duplicate-key fix with unique order keys; 69 targeted tests, verify exit 0 |
| C6 a11y / typography | done (head `5ca0d61`, review pending) | [c6-audit.md](c6-audit.md) | `5ca0d61` (orchestrator commit; worker did not commit) | 40 fresh axe scans (28 admin lifecycle + 12 buyer order detail) 0 violations; `orders-states-typography` 40/40; new `order-detail-typography` RED 4 failed → minimal `break-words` fix → GREEN 60/60; residuals documented (API-dependent specs not rerun, `order.error.title` NBSP needs ru.ts, 320@200% total-row reflow) |
| C7 verify / preview smoke | done (head `5ca0d61`) | this file, [c7-preview-smoke.md](c7-preview-smoke.md) | `5ca0d61` (orchestrator commit; worker did not commit) | orchestrator verify на head exit 0: web 433/API 549/shared 219/i18n 4/strict 12 ([orchestrator-verify.txt](orchestrator-verify.txt)); local preview build + HTTP/browser smoke `/` and `/orders` ([c7-preview-http.txt](c7-preview-http.txt), [c7-preview-browser.json](c7-preview-browser.json)); worker pre-rebase `c7-verify.txt` — исторический лог |

## C6 fresh evidence links

- `c6-audit.md` — requirement → test/evidence matrix, gaps, residuals.
- `c6-typography-run.txt` — `orders-states-typography.spec.ts` 40 passed,
  Vite dev `127.0.0.1:5173`, route stubs.
- `c6-red-order-detail-typography.txt` — RED 56 passed / 4 failed
  (order detail H2 overflow at 320@200%).
- `c6-green-order-detail-typography.txt` — GREEN 60 passed after minimal
  `break-words` fix in `OrderPage.tsx` / `AdminOrderPage.tsx`.
- `c6-lifecycle-a11y-off.txt`, `c6-lifecycle-a11y-on.txt`,
  `c6-order-detail-a11y-off.txt` — fresh axe runs (flags off/on).
- `c6-axe-lifecycle-summary.json` (28 scans, 0 violations),
  `c6-axe-order-detail-summary.json` (12 scans, 0 violations).
- `c6-typography-residual-probe.txt` — residual H2/row probes.

## Notes / boundaries

- `openspec/changes/08-order-lifecycle/tasks.md` is not edited here per
  `owns:`; coordinator marks C6/C7 after review.
- Browser e2e is a local manual gate (`apps/web/e2e/README.md:115-130`);
  no run in this task is CI or production, and local preview is
  `vite preview` on `127.0.0.1:4173`, not `localhand.store`.
- OpenSpec: `No spec change: tests/evidence; flags default off; only
  minimal H2 overflow CSS fix (break-words) and e2e coverage.`
