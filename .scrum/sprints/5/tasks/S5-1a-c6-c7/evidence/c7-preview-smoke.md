# C7 — Local preview smoke (not prod / not CI)

- Task: S5-1a-c6-c7 (change `08-order-lifecycle`, C7).
- Date: 2026-12-18.
- Environment: local `vite preview` on `http://127.0.0.1:4173`, built
  web bundle from this worktree; API responses stubbed in the browser
  routes. **Not** `localhand.store`, **not** CI, **not** prod.
- Test data is fictional (`Демо-магазин`, `Куртка 90-х`,
  вымышленный телефон); no real PII in logs or JSON.

## Commands and results

| Step | Command | Exit | Result / log |
| --- | --- | ---: | --- |
| Build | `pnpm --filter @localhand/web build` | 0 | `✓ built`, dist written ([c7-preview-build.txt](c7-preview-build.txt)) |
| Preview server | `pnpm --filter @localhand/web exec vite preview --host 127.0.0.1 --port 4173 --strictPort` | served until harness SIGTERM | `Local: http://127.0.0.1:4173/` ([c7-preview-server.log](c7-preview-server.log)). The stop trap makes pnpm log `ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL` after checks finish; all HTTP/browser checks below exited 0 while the server was up. |
| HTTP smoke | `curl -sS` `/` and `/orders` | 0 | both `HTTP/1.1 200 OK`, `Content-Type: text/html`, body 1197 bytes, `<div id="root">` present ([c7-preview-http.txt](c7-preview-http.txt)) |
| Browser smoke | headless Chromium against `127.0.0.1:4173` with route stubs | 0 | `/` and `/orders` at 320 and 1440: status 200, h1 visible, `scrollWidth == clientWidth`, console/page errors `[]`; `/orders/4242` at 320@200% text zoom: `Состав` H2 `textRight=229 <= boxRight=253`, `overflow-wrap: break-word`, preview built bundle includes the C6 fix ([c7-preview-browser.json](c7-preview-browser.json)) |
| Verify | Orchestrator `pnpm verify` на head `5ca0d61` (`DATABASE_URL_TEST=<isolated orch test DB>`) | 0 | typecheck/lint/format/check:public/check:i18n/test/build/openspec: web 433, API 549, shared 219, i18n 4, openspec 12/12 strict ([orchestrator-verify.txt](orchestrator-verify.txt)); worker pre-rebase [c7-verify.txt](c7-verify.txt) — исторический лог, не head-гейт |

## Raw smoke numbers / known exception

- Base smoke: `/` 320 `scrollWidth 320 / clientWidth 320`; `/orders` 320
  `320/320`; `/` 1440 `1440/1440`; `/orders` 1440 `1440/1440`.
- `/orders/4242` at 320 with `document.documentElement.style.fontSize =
  "200%"`: H2 `Состав` fits inside its box (`229 <= 253`), but the page
  reports `scrollWidth 363 > clientWidth 320` from the existing total row
  value `4 200 ₽` (`OrderPage.tsx:554-558`, `flex justify-between` without
  wrap). This is the same PBI-10-class 320@200% page-level reflow
  exception recorded in `docs/design/typography.md` §5 and used by
  `orders-states-typography.spec.ts`; the C6 detail probe and line-box
  gate record it explicitly in `c6-audit.md` §3 and
  `c6-typography-residual-probe.txt`. It is not the H2 and was not
  changed in this task.

## Boundaries

- Preview smoke is a local built-bundle smoke only; no deploy, no real
  API, no DB, no S3, no external network. Not a substitute for CI or
  production smoke.
- No screenshots committed to evidence (none with PII were produced);
  logs/JSON only. `apps/web/test-results/` is gitignored.
