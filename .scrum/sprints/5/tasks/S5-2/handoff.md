# Handoff: S5-2 API split (PR 1/2)

> **Context:** `status: active` · `updated: 2026-12-01` · `owner: Worker` ·
> `sprint: 5` · `task: S5-2` · `change: 09-orders-pagination` ·
> links: [brief](brief.md) · [report](report.md) · [evidence](evidence/)

## Сделано

- Branch `task/S5-2-pagination-api` from `main fb0af19`.
- Code SHA `bd6e0d2db96f15927c1d67ca85aa567a3281d2b7`.
- Shared cursor schemas/constants/tests; API cursor codec, keyset
  service, routes, 400/401, logging, DB/e2e tests; API-only evidence.
- Test-only web fixture updates (`orderList`) keep old web tests green
  against the new additive response. Production web and i18n untouched.
- `pnpm verify` exit 0; strict 09/all; diff-check; size 662/96.

## Осталось

- Create `task/S5-2-pagination-web` from this branch; apply web/i18n
  production changes + final web tests + axe evidence.
- Copy/merge `apps/web/src/lib/api.ts` and `packages/i18n` on top of
  `fb0af19` C2b changes (manual evidence upload); do not revert them.
- Review not-author; then merge API PR, then web PR (stacked base).
- No push/merge/PR in this task.

## Грабли

- Strict path split is impossible with a green full verify while the old
  web tests consume the old response shape; the fixture-only update is
  the smallest compatible change.
- DB tests need one-time PG18 `C.utf8` on port 55470; logs test asserts
  the source audit has one `info` list-metadata call with
  `limit/total/hasCursor` and no cursor.

## Read-back получателя

«Понял: API PR `bd6e0d2` зелёный на `fb0af19`, size 662; web PR поверх
добавит `apps/web`/`i18n` и финальные тесты. Делаю: web slice, не
реверчу C2b. Не трогаю: main, 08/11, `openspec/specs/`, state/board.»

## Review #140

- Code `ed90d43` addresses P2-1/P2-2 in tests only; route DB 21/21 and
  API typecheck exit 0. Evidence `evidence/review-140-p2.txt`.
- P3 drift (proposal `Status: plan`, board/tasks) is left to SM at merge;
  do not edit specs/board in this branch.
