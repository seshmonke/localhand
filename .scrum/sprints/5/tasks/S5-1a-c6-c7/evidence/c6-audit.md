# C6 audit — a11y/typography order lifecycle (08)

- Task: S5-1a-c6-c7 (change `08-order-lifecycle`, C6).
- Date: 2026-12-18.
- Branch: `task/S5-1a-c6-c7-a11y` (base `origin/main 09adefb`, head `5ca0d61`).
- Scope: order pages/lists (`/orders`, `/orders/:id`, `/admin/orders`,
  `/admin/orders/:id`) lifecycle surfaces; flags default off; production
  code changed only for a real RED defect (`break-words` on two H2).
- Method: read existing tests/evidence, then fresh local browser runs
  against Vite dev / local preview with route stubs. API/DB-dependent specs
  are referenced with their boundary, not claimed as rerun.
- Paths below are repo-relative; evidence files are in this folder. Local
  runs are **not CI and not prod**.
- Existing C evidence used: [C1 report](../../S5-1a-c1/report.md),
  [C1 audit](../../S5-1a-c1/evidence/c1-audit.md),
  [C4 report](../../S5-1a-c4/report.md),
  [C4 audit](../../S5-1a-c4/evidence/c4-audit.md),
  [C5 report](../../S5-1a-c5/report.md),
  [C5 audit](../../S5-1a-c5/evidence/audit-c5.md),
  [D4 report](../../S5-1a-d4/report.md),
  [D4 axe summary](../../S5-1a-d4/evidence/axe-summary.txt).

## 1. Requirement → coverage

| Requirement C6 | Existing tests / evidence (file:line) | Fresh run / status |
| --- | --- | --- |
| Keyboard actions | `apps/web/e2e/lifecycle-flow.spec.ts:74-83` (carrier Shift+Tab/Tab, track, Enter submit), `:90-94` (ship via Space), `:121-134` (buyer 3 ack checkboxes via Space/Tab + Enter), `:153-173` (seller ack Space, deliver Enter, success focused); unit `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:946-960` (blocked ship focusable, Enter ignored), `:1247-1266` (blocked deliver focusable, Enter/Space ignored); lists `apps/web/e2e/orders-pagination.spec.ts:50-82` (Tab/Enter/Space, focus list region); `C1 audit` rows for list keyboard (opt-in runner) | D4 evidence: [e2e-lifecycle-run-final.txt](../../S5-1a-d4/evidence/e2e-lifecycle-run-final.txt) (14 passed/4 skipped, API/DB manual stack); not rerun here (API-DB boundary). Unit tests are in `pnpm verify` 433/433 web. |
| Focus management | `apps/web/src/components/orders/BuyerDeliveryActions.tsx:31-34` (focus confirm button on step open), `apps/web/src/components/admin/AdminDeliveryCard.tsx:331,909-911` (success `output` `tabIndex={-1}` + focus), `apps/web/src/components/orders/focusOrderListStateHeading.ts:1-11` (focus state H2 on empty/out-of-range); tests `apps/web/src/pages/OrderPage.test.tsx:652-655` (`Да, получил` focused), `apps/web/e2e/lifecycle-flow.spec.ts:171-173` (success focused); `apps/web/e2e/layout.spec.ts:420-440` (card focus ring ≥4px, not clipped); `C1 audit` list focus rows (`OrdersPage.test.tsx:502,544,574`, `AdminOrdersPage.test.tsx:394,437,454`) | `pnpm verify` exit 0; D4 flow focus evidence cited (not rerun, API-DB boundary); `layout.spec` not rerun (API-DB boundary). Stub axe runs below cover focus styles via WCAG rules; contrast/focus ring CSS `apps/web/src/index.css:66-69`. |
| Labels | `apps/web/src/components/orders/ManualDeliveryAck.tsx:104-130` (fieldset legend + wrapping labels + `aria-describedby` note + `aria-required`); `apps/web/src/components/admin/AdminDeliveryCard.tsx:720-740` (section `aria-labelledby`, radiogroup `aria-labelledby`), `:660-684` (ship field label/hint); `apps/web/src/components/orders/DeliverySummaryCard.tsx:96-99`, `OrderEvidenceCard.tsx:34-40`, `OrderPage.tsx:303-306,537-540`, `AdminOrderPage.tsx:128-134` (region/section named by heading); tests `OrderPage.test.tsx:857-874` (labels/required), `AdminDeliveryCard.test.tsx:1500-1509` (checkbox accessible name + group), `:1824` (`aria-describedby` error id); axe tags `apps/web/e2e/lifecycle-a11y.spec.ts:19` (wcag2a/2aa/21a/21aa/22a/22aa include `label`, `label-title`, `button-name`) | Fresh axe scans: 28 admin lifecycle + 12 buyer order detail = 40 scans, 0 violations (`c6-axe-lifecycle-summary.json`, `c6-axe-order-detail-summary.json`); new `order-detail-a11y.spec.ts:256-264` asserts ack checkbox `aria-describedby` resolves and submit is disabled until required. |
| Contrast / focus ring / dark theme | Tokens `apps/web/src/index.css:14-34` (`ink`/`paper` swap `#0a0a0a`/`#ffffff`; `data-theme="dark"`), `:66-69` (`:focus-visible` 3px outline); theme switch via `document.documentElement[data-theme]` + `colorScheme` in `apps/web/e2e/lifecycle-a11y.spec.ts:35-43`; axe WCAG2AA `color-contrast` included in `AXE_TAGS` (`lifecycle-a11y.spec.ts:19`, `order-detail-a11y.spec.ts:14`, `a11y.spec.ts:20`, `delivery-a11y.spec.ts:18`, `layout.spec.ts:31`) | Fresh scans 320/1440 × light/dark: 28 admin (`c6-axe-lifecycle-summary.json`) + 12 buyer order detail (`c6-axe-order-detail-summary.json`), 0 violations, 0 serious/critical. `a11y.spec.ts`, `delivery-a11y.spec.ts`, `layout.spec.ts` need real API/DB and are not rerun; see §3 boundary. |
| `aria-disabled` / `aria-describedby` unavailable actions | Ship button `apps/web/src/components/admin/AdminDeliveryCard.tsx:703-705` (`aria-disabled`, `aria-describedby` hint when `!canShip`; native disabled only while pending); deliver button `:885-892` (`aria-disabled`, `aria-busy`, described-by ack hint / waiting hint); hints `:655-660,822-836`. Tests `AdminDeliveryCard.test.tsx:896-909`, `:911-926`, `:928-944`, `:946-960` (ship: aria-disabled true, not native-disabled, accessible description, keyboard focusable, Enter no-op); `:1234-1244`, `:1247-1266` (deliver: aria-disabled + description + click/Enter/Space no-op); `:1434-1439`, `:1500-1509` (manual ack missing: disabled + accessible description + group), `:1790-1803`, `:1820-1827` (files pending/error). C4 audit `c4-audit.md:17-18` | `pnpm verify` exit 0 (web 433/433); D4 axe flags on/off covers these states (28 scans). Buyer ack submit uses native `disabled` (`ManualDeliveryAck.tsx:131-137`) while checkboxes point to the visible note via `aria-describedby` (`:104-119`); tests `OrderPage.test.tsx:854-874` and fresh flags-on browser test `order-detail-a11y.spec.ts:245-264` (`toBeDisabled`, described-by target visible, axe 0). Native disabled is intentional for form submit; not a gap. Buyer confirm buttons render only when available; waiting hint is `aria-live="polite"` (`BuyerDeliveryActions.tsx:101-104`), tests `OrderPage.test.tsx:1503-1527,1529-1558,1560-1598`. Pagination uses native disabled (`OrderListPagination.tsx:18-23`). |
| History `<ol>/<time>` | Buyer `apps/web/src/pages/OrderPage.tsx:331-349` (`<ol aria-live="polite">`, `<li>`, `<time dateTime=…>`); seller `apps/web/src/components/admin/AdminDeliveryCard.tsx:186-204`; unit `OrderPage.test.tsx:233-242`, `:399-415` (`tagName "OL"`, 2 events, 2 `<time dateTime>`), `AdminDeliveryCard.test.tsx:194-200`; C1 negative control `nc-02-history-ol` (UL mutation fails, `c1-audit.md:99`); C1 audit row `c1-audit.md:27,34` | `pnpm verify` exit 0; fresh browser `order-detail-a11y.spec.ts:170-180` asserts `OL`, listitem count and `time[datetime]` count at 320/1440 light/dark flags off (shipped/delivered) and flags on (ack) — `c6-order-detail-a11y-off.txt` 8 passed; flags-on 4 passed in `c6-lifecycle-a11y-on.txt`. |
| axe 320/1440 light/dark | Permanent `apps/web/e2e/lifecycle-a11y.spec.ts` (28 scans: flags off 4, flags on waiting/ready/pending/error 16, files on track/receipt 8); `apps/web/e2e/a11y.spec.ts:77-157` buyer pages incl. `/orders/:id` and `:243-341` lifecycle order (gated `LIFECYCLE_A11Y=1`, needs API); `apps/web/e2e/delivery-a11y.spec.ts:18-200`; `apps/web/e2e/layout.spec.ts:883-971` admin pages; `apps/web/e2e/orders-pagination.spec.ts:145-170` lists (opt-in) | Fresh reruns: `lifecycle-a11y.spec.ts` flags off 4 passed/8 skipped (`c6-lifecycle-a11y-off.txt`) + flags on/files on 8 tests/24 scans (`c6-lifecycle-a11y-on.txt`) → merged 28 scans, 0 violations, 0 serious/critical (`c6-axe-lifecycle-summary.json`). New `order-detail-a11y.spec.ts`: 8 flags-off scans (buyer manual shipped/delivered) + 4 flags-on scans (buyer manual ack form) = 12 scans, 0 violations (`c6-axe-order-detail-summary.json`, logs `c6-order-detail-a11y-off.txt`, `c6-lifecycle-a11y-on.txt`). Total fresh 40 scans. API-dependent specs in §3 are referenced, not rerun. |
| Display typography H2/CTA | Existing `apps/web/e2e/orders-states-typography.spec.ts` (2 new order-list H2 states × 320/768/1024/1440 × light/dark × base+text-zoom-200 + page-zoom-200 720/640 = 40 tests; headings `:18-21`, matrix `:165-220`); shared `ScreenState` H2 `apps/web/src/components/ScreenState.tsx:31`; order detail H2 `OrderPage.tsx:538`, `AdminOrderPage.tsx:129-132`; order list card H2 `OrdersPage.tsx:293`, admin mobile card `AdminOrdersPage.tsx:321`; CTA buttons are non-display `font-body text-base` (`packages/ui/src/button.tsx:7-16`) | Fresh: `orders-states-typography.spec.ts` 40 passed exit 0 (`c6-typography-run.txt`). New `apps/web/e2e/order-detail-typography.spec.ts:218-287` covers buyer detail H2 `Состав`, admin detail H2 `Состав`, `/orders` card H2 `Заказ №4242` × 20 scenarios = 60 tests; RED before fix 4 failed (`c6-red-order-detail-typography.txt`), minimal `break-words` fix, GREEN 60 passed (`c6-green-order-detail-typography.txt`). Preview bundle check: `c7-preview-browser.json` `/orders/4242` 320@200% `textRight=229 <= boxRight=253`, `overflow-wrap: break-word`. |

## 2. Gaps found and closed

### 2.1 Order detail H2 overflow at 320@200% text zoom (real RED defect)

- RED: `apps/web/e2e/order-detail-typography.spec.ts` failed 4/60:
  `buyer-detail`/`admin-detail` × `320 light/dark text-zoom-200`:
  `line 1 overflows right: 262.25 > 253` — the `Состав` H2 box is 186px
  wide at 320@200% while the single word is 195px; no wrap existed.
  Log: [c6-red-order-detail-typography.txt](c6-red-order-detail-typography.txt)
  (56 passed / 4 failed, exit 1).
- Fix (minimal, production): `break-words` (`overflow-wrap: break-word`)
  added to the two detail H2s:
  `apps/web/src/pages/OrderPage.tsx:538` and
  `apps/web/src/pages/AdminOrderPage.tsx:129-132`. No text, key, status,
  flag or contract changes.
- GREEN: same spec 60/60 passed, exit 0
  ([c6-green-order-detail-typography.txt](c6-green-order-detail-typography.txt)).
  At 320@200% the heading now breaks as a broken-word exception (`Соста` /
  `в`) per `docs/design/typography.md` §5; all other widths/themes/zooms
  unchanged. Normal widths show the same one-line heading.

### 2.2 Buyer order detail lifecycle axe coverage (coverage gap)

- No stub-based axe scan existed for `/orders/:id` lifecycle states; the
  API-dependent `a11y.spec.ts:243-341` is gated by `LIFECYCLE_A11Y=1` and
  needs the manual-only stack, and D4's 28 permanent scans cover the admin
  page only.
- Added `apps/web/e2e/order-detail-a11y.spec.ts`:
  - flags off (default suite): manual `shipped` and `delivered` buyer
    detail (delivery summary, history `<ol>/<time>`, evidence card,
    no ack/confirm when flags off) × 320/1440 × light/dark = 8 scans;
  - flags on (`test:e2e:lifecycle`): manual `shipped` buyer ack form
    (4 checkboxes, disabled submit, `aria-describedby` target visible,
    history semantics) × 320/1440 × light/dark = 4 scans.
- Added the spec to `apps/web/playwright.lifecycle.config.ts:29-33` so
  flags-on scans run with the existing flags-on Vite servers.
- Fresh runs: flags off 8 passed/4 skipped
  ([c6-order-detail-a11y-off.txt](c6-order-detail-a11y-off.txt)); flags
  on 4 passed (inside
  [c6-lifecycle-a11y-on.txt](c6-lifecycle-a11y-on.txt), 12 passed/12
  skipped combined with `lifecycle-a11y.spec.ts`). Merged summary:
  [c6-axe-order-detail-summary.json](c6-axe-order-detail-summary.json)
  — 12 scans, 0 violations, 0 serious/critical.

## 3. Boundaries, residuals and non-goals

- **Not rerun (API/DB/fake-provider boundary):** `a11y.spec.ts`,
  `delivery-a11y.spec.ts`, `layout.spec.ts`, `orders-pagination.spec.ts`,
  `lifecycle-flow.spec.ts` and `orders-pagination-preview.spec.ts` need a
  running API/DB (and some an opt-in runner). Their code/line references
  are cited above; D4 evidence is cited for `lifecycle-flow` and
  `lifecycle-a11y`; no pass is claimed for these in this task.
- **Buyer confirm flag:** `VITE_BUYER_CONFIRM_DELIVERED_ENABLED` is off in
  the lifecycle config (`apps/web/playwright.lifecycle.config.ts:21-25`)
  and in default dev; the CDEK two-step confirm UI is covered by unit tests
  (`OrderPage.test.tsx:612-670,1503-1598`) and by the API-gated
  `a11y.spec.ts:243-341`, not by a fresh stub axe scan. Residual; no
  production/flag change.
- **Order detail error H2 copy residual (outside owns):**
  `order.error.title` “Заказ не загрузился”
  (`packages/i18n/src/resources/ru.ts:276`) wraps at 320 base as
  `Заказ не` / `загрузился` and at 768@200% text zoom as `Заказ не` /
  `загрузился` — a service word `не` at line end. `order.notFound.title`
  “Заказ не найден” fits at 320 (230/234px). Fixing the error string needs
  an NBSP in `ru.ts`, which this task must not touch; the shared
  `ScreenState` H2 itself is covered by `orders-states-typography.spec.ts`
  with safe order-list strings. Probe:
  [c6-typography-residual-probe.txt](c6-typography-residual-probe.txt).
  Follow-up owner: Copywriter/i18n (separate PBI), not a C6 pass claim.
- **Order detail 320@200% page-level reflow:** `scrollWidth=363 >
  clientWidth=320` comes from the existing total row value
  `4 200 ₽` (`OrderPage.tsx:554-558`, `flex justify-between` without wrap),
  not from the H2; the typography spec uses the same PBI-10-class
  exception as `orders-states-typography.spec.ts` for 320@200% text zoom;
  200% page zoom at 720/640 passes with no overflow. Probe:
  [c6-typography-residual-probe.txt](c6-typography-residual-probe.txt);
  preview smoke records the raw numbers in `c7-preview-browser.json`.
  Residual outside C6 H2/CTA change; existing layout debt.
- **Display CTA:** order pages/lists have no display CTA heading; all
  action buttons use non-display `font-body text-base` (`button.tsx:9`).
  H1/hero line-box gates belong to `layout.spec.ts` (hero) and H1 UI-PBI;
  C6 asks H2/CTA and H2s on order pages/lists are covered above.
- **Other:** D4 P3 duplicate key already fixed in C5 (`OrderPage.tsx`
  keys with `order.id`); D4 carrier-confirm/foreign-404 and A2b/D6/D7 are
  out of scope. No new dependencies; no flags enabled; threat model,
  contract/property and SLO unchanged; local runs are not CI/prod.

## 4. Conclusion

- No uncovered C6 requirement remains without a cited test/evidence or an
  explicit residual above; two real gaps were closed (order detail H2
  overflow RED→GREEN with minimal `break-words`; buyer order detail
  lifecycle axe 12 scans).
- Production diff: only `break-words` in two H2 classes (3 lines) +
  lifecycle config `testMatch` addition.
- Doc change: `No spec change: tests/evidence; UI behavior otherwise
  unchanged; flags default off.`
