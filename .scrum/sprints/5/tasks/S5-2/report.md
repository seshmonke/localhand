# Report: S5-2 API split (PR 1/2)

> **Context:** `status: active` · `updated: 2026-12-01` · `owner: Worker` ·
> `sprint: 5` · `task: S5-2` · `change: 09-orders-pagination` ·
> links: [brief](brief.md) · [handoff](handoff.md) · [evidence](evidence/)

## Итог

- API/shared slice of 09: cursor contract, keyset API, scoped total,
  400/401, ≤4 SQL, logs, DB tests. Code SHA
  `bd6e0d2db96f15927c1d67ca85aa567a3281d2b7`.
- `pnpm verify` exit 0: shared 185, i18n 4, web 382, api 485,
  openspec 12/12. Strict 09/all, diff-check — exit 0.
- Size 662 additions / 96 deletions (limit 1200).
- Evidence: [split-api.txt](evidence/split-api.txt),
  [08-verify.txt](evidence/08-verify.txt).

## Deviation from the path split

The strict "no apps/web" rule makes full verify red: the new shared
`OrderListResponseSchema` is consumed by the old web client, so 20 old
web fixtures fail until they include `total`/`nextCursor`. This PR
therefore includes **test-fixture updates only** in
`OrdersPage/AdminOrdersPage/CheckoutPage/LoginPage` tests plus
`apps/web/src/test/order-list.ts`. No web production or i18n file is
changed; the old web UI still parses the additive API response.

## Checks

| Command | Exit | Result |
|---|---:|---|
| shared targeted | 0 | 185/185 |
| API targeted (PG18 C.utf8 :55470) | 0 | cursor+route+logs+buyer e2e |
| `pnpm verify` | 0 | shared 185, i18n 4, web 382, api 485, openspec 12/12 |
| `openspec validate 09 --strict` | 0 | valid |
| `openspec validate --all --strict` | 0 | 12/12 |
| `git diff --check` | 0 | clean |
| size | — | 662/96 |

## Handoff

- Next: `task/S5-2-pagination-web` adds web/i18n production changes and
  the final navigation tests, including the permanent axe/e2e evidence.
- Do not drop the web fixture updates: they keep the API-first PR green;
  the web PR replaces them with the final `orderList` fixtures and adds
  cursor behavior.

## Review #140 P2 / P3 drift

- P2-1 fixed in `ed90d43`: cursor 2020 returns exactly `[]`; cursor 2030
  returns exactly `[4,3,2,1]` own rows with `total: 4`, `nextCursor: null`.
- P2-2 fixed in `ed90d43`: `limit=1` and `limit=50` both assert
  `listQueries === 4`; empty page keeps `=== 2`.
- Targeted route DB 21/21, API typecheck exit 0.
- P3 drift: `openspec/changes/09-orders-pagination/proposal.md` still
  `Status: plan`; board/tasks are not updated by this code PR — SM
  updates at merge. No specs/board/state changes here.
