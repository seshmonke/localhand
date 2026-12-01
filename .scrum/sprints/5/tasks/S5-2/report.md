# Report: S5-2 web split (PR 2/2)

> **Context:** `status: active` · `updated: 2026-12-01` · `owner: Worker` ·
> `sprint: 5` · `task: S5-2` · `change: 09-orders-pagination` ·
> links: [brief](brief.md) · [handoff](handoff.md) · [evidence](evidence/)

## Итог web PR

- Web/i18n slice of 09, stacked on `task/S5-2-pagination-api`
  (`94b250c`). Code SHA
  `9af23a18b552a3c7b3b62091b334722b81ed5c91`.
- `pnpm verify` exit 0: shared 185, i18n 4, web 387, api 485,
  openspec 12/12. Strict 09/all, diff-check — exit 0.
- Size **725 additions / 39 deletions** vs API branch (limit 1200);
  stacked total vs main 1387/135.
- Axe 8/8 scans, 0 violations, no overflow 320/1440 light/dark.
- C2b web changes kept (manual evidence upload in `api.ts`,
  `AdminDeliveryCard`, `features`, i18n keys); no revert.
- Evidence: [split-web.txt](evidence/split-web.txt),
  [14-verify-web.txt](evidence/14-verify-web.txt),
  [07-axe-run.txt](evidence/07-axe-run.txt).

## PR 1/2 context (API branch)

- API/shared slice: cursor contract, keyset API, scoped total, 400/401,
  ≤4 SQL, logs, DB tests. Code SHA `bd6e0d2`; verify green; size 662/96.
- Test-only web fixture updates keep old web tests green in PR1; PR2
  replaces them with final `orderList` fixtures and navigation tests.

## Checks (web PR)

| Command | Exit | Result |
|---|---:|---|
| `pnpm verify` | 0 | shared 185, i18n 4, web 387, api 485, openspec 12/12 |
| `openspec validate 09 --strict` | 0 | valid |
| `openspec validate --all --strict` | 0 | 12/12 |
| `pnpm check:i18n` | 0 | 762 keys, 0 findings |
| ad-hoc axe 8 scans | 0 | 0 violations, no overflow |
| `git diff --check` | 0 | clean |
| size vs API branch | — | 725/39 |

## Handoff

- Merge API PR first, then web PR (base `task/S5-2-pagination-api`).
- Remaining DoD: Copywriter review of new `orders.pagination.*`,
  typography gate for new H2 state titles, non-author review, permanent
  e2e/preview/perf if required, archive 09 after both merges.

## Copy review #141

- REQUEST_CHANGES applied 1:1 in `3c775e3`:
  `outOfRange.description` → «В ваших заказах такой страницы нет.»;
  `invalidCursor.description` → «Не удалось открыть страницу из ссылки.»
- Assertions updated in OrdersPage/AdminOrdersPage tests.
- `pnpm check:i18n` exit 0; targeted web 40/40; full web 387/387.
- Evidence: `evidence/review-141-copy.txt`. No API/server/spec/board changes.

## Scrum review #141

- Flake fixed in `857e720`: expired 401 mock before login; 20/20 targeted
  runs pass (17/17 each). Evidence `evidence/flake-141-20x.txt`.
- Genuine TDD: RED `18debca` (`previousOrderListTrail` null without
  sessionStorage) → GREEN `158c0e5` (in-tab memory fallback); logs in
  `evidence/red-141-helper.txt` / `green-141-helper.txt`.
- Typography `594f410`: 40 line-box/200% scans, 40/40, screenshots in
  `evidence/typography-141/`; NBSP titles + `break-words`; explicit
  short-heading and PBI-10 320@200% exceptions recorded.
- P3: stale OrdersPage comment updated; axe reset states 4/4, 0 violations
  (`evidence/axe-reset-141-run.txt`); proposal Status/board/tasks — SM at
  merge.
- Checks: full web 388/388, typecheck 0, check:i18n 0, `pnpm verify` 0,
  diff-check 0; size vs API branch 997/43 (limit 1200).
