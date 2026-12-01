# Handoff: S5-2 web split (PR 2/2)

> **Context:** `status: active` · `updated: 2026-12-01` · `owner: Worker` ·
> `sprint: 5` · `task: S5-2` · `change: 09-orders-pagination` ·
> links: [brief](brief.md) · [report](report.md) · [evidence](evidence/)

## Сделано

- Branch `task/S5-2-pagination-web` from
  `task/S5-2-pagination-api` (`94b250c`).
- Web code SHA `9af23a18b552a3c7b3b62091b334722b81ed5c91`.
- Web/i18n: cursor URL + sessionStorage trail, next/prev, params,
  empty/invalid/out-of-range/error/401 states, card back links,
  `orders.pagination.*`, final RTL tests, axe evidence.
- C2b (#138) web changes merged, not reverted: manual evidence upload,
  `AdminDeliveryCard`, `features`, i18n keys.
- `pnpm verify` exit 0 (shared 185, i18n 4, web 387, api 485,
  openspec 12/12); strict 09/all; diff-check; size 725/39 vs API branch.
- Axe ad-hoc 8/8, 0 violations, no overflow.

## Осталось

- Merge API PR (`bd6e0d2`) first, then this PR with base
  `task/S5-2-pagination-api`.
- Copywriter review of new `orders.pagination.*`; typography gate for new
  H2 state titles; non-author review.
- D4 permanent browser e2e, D7 preview smoke, D8 perf seed if the change
  DoD requires them in this slice.
- Archive 09 only after both merges; no push/merge/PR in this task.

## Грабли

- PR2 is stacked: its review diff must be `task/S5-2-pagination-api..HEAD`
  (725 additions), not `main..HEAD` (1387 = stacked total).
- `apps/web/src/lib/api.ts` and `i18n/ru.ts` needed a 3-way merge with
  C2b; both sides' imports/keys were kept.
- The API branch's fixture-only web changes are replaced here by the final
  `orderList` fixtures and navigation tests.

## Read-back получателя

«Понял: PR2 `9af23a1` поверх API `bd6e0d2`, size 725 vs API, verify/axe
зелёные, C2b не реверснут. Делаю: merge API→web, review, archive 09.
Не трогаю: main, 08/11, `openspec/specs/`, state/board.»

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
