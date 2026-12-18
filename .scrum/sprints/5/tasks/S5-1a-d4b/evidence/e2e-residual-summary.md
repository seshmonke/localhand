# E2E residual run — S5-1a-d4b

- Base: `origin/main` `1535864` (branch `task/S5-1a-d4b-browser`).
- Base URL: `http://localhost:5173` (default `apps/web/playwright.config.ts`).
- Stack: Vite dev only (`--port 5173 --strictPort --bypass-lock`), Chromium
  Playwright; all API responses are route stubs, no API/DB.
- Vite flag for the UI under test: `VITE_BUYER_CONFIRM_DELIVERED_ENABLED=true`
  only in the test server process; production defaults and `.env.example`
  unchanged.

## GREEN: flags-on Vite, full spec

```bash
VITE_BUYER_CONFIRM_DELIVERED_ENABLED=true \
  pnpm --filter @localhand/web dev -- --port 5173 --strictPort --bypass-lock &
LIFECYCLE_UI_FLAGS=on \
  pnpm --filter @localhand/web exec playwright test e2e/order-detail-lifecycle-residual.spec.ts
```

- Exit: `0` ([e2e-residual-exit.txt](e2e-residual-exit.txt)).
- Summary: **6 passed (9.5s)** ([e2e-residual-run.txt](e2e-residual-run.txt)).
- Tests (list):
  1. CDEK delivered: two-step confirm posts an empty body, refetches and
     turns read-only — passed.
  2. CDEK in_transit: shows the waiting hint and no confirm button — passed.
  3. DOM history uses an ordered ol/li/time list with actor roles — passed.
  4. Foreign buyer order 404 shows not-found without data or actions — passed.
  5. Foreign seller order 404 shows not-found without lifecycle actions —
     passed.
  6. Manual evidence retry after 500 shows clean preview without storage
     key or PII — passed.

## RED negative control: flags-off Vite, LIFECYCLE_UI_FLAGS=on

Same spec against Vite without `VITE_BUYER_CONFIRM_DELIVERED_ENABLED=true`
proves the flags-on tests fail by the expected reason (missing lifecycle UI):

- Exit: `1` ([red-flags-off-confirm.exit.txt](red-flags-off-confirm.exit.txt)).
- Summary: **2 failed, 4 passed**; failed tests: CDEK delivered confirm and
  `in_transit` guard (`getByRole("region", { name: "Получение" })` not
  found); response-independent tests still pass
  ([red-flags-off-confirm.txt](red-flags-off-confirm.txt)).

## Default-suite compatibility: flags-off Vite, no LIFECYCLE_UI_FLAGS

- Exit: `0`
  ([e2e-residual-default-flags-off.exit.txt](e2e-residual-default-flags-off.exit.txt)).
- Summary: **4 passed, 2 skipped** — the two flags-on carrier tests skip and
  the residual 404/history/evidence tests pass
  ([e2e-residual-default-flags-off.txt](e2e-residual-default-flags-off.txt)).
