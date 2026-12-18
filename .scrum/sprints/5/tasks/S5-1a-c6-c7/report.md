# Report: S5-1a-c6-c7 — C6 a11y/typography + C7 preview smoke

> **Context:** `status: done (head 5ca0d61; review pending)` · `updated: 2026-12-18` ·
> `owner: scrum-worker` · `sprint: 5` · `task: S5-1a-c6-c7` ·
> `change: 08-order-lifecycle` · `tier: T2-путь, tests/evidence only + minimal RED CSS fix` ·
> `branch: task/S5-1a-c6-c7-a11y` · `base: origin/main 09adefb` · `head: 5ca0d61` ·
> links: [brief](brief.md) · [handoff](handoff.md) · [evidence](evidence/) ·
> [C6 audit](evidence/c6-audit.md) · [C7 evidence](evidence/c7-evidence.md) ·
> [preview smoke](evidence/c7-preview-smoke.md) ·
> [spec](../../../../../openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md)

## Итог для координатора (≤ 10 строк)

- Статус: **done** — C6 audit + пробелы закрыты, C7 verify и локальный
  preview smoke пройдены; изменения в head `5ca0d61` (commit оркестратора,
  worker не коммитил), ревью/PR pending; флаги off.
- C6: 40 свежих axe-сканов (28 admin lifecycle + 12 buyer order detail),
  0 violations / 0 serious-critical; `orders-states-typography` 40/40;
  новый order detail typography 60/60 после RED (4 fail: H2 overflow
  320@200%) → минимальный `break-words` на двух H2 (`OrderPage`,
  `AdminOrderPage`).
- C7: `pnpm verify` exit 0 на head `5ca0d61` (web 433, API 549,
  shared 219, i18n 4, openspec 12/12; `orchestrator-verify.txt`);
  локальный preview `127.0.0.1:4173`: build exit 0,
  HTTP `/` и `/orders` 200, браузерный smoke 320/1440 + `/orders/4242`
  320@200% — 0 console errors; **это локальный preview, не прод/CI**.
- Evidence: [c6-audit.md](evidence/c6-audit.md),
  [c7-evidence.md](evidence/c7-evidence.md),
  [c7-preview-smoke.md](evidence/c7-preview-smoke.md), логи/JSON в
  [evidence/](evidence/); size 572 additions ≤ 1200; prettier/diff-check 0.
- Осталось: ревью не-автора; координатору — отметить C6/C7 в `tasks.md`
  (не редактировал по owns). Residual: API-зависимые axe/flow спеки не
  перезапускались (граница, ссылки на D4); `order.error.title` NBSP —
  follow-up Copywriter/i18n (нужен `ru.ts`); 320@200% page reflow от
  строки итога — существующий PBI-10-класс; buyer confirm flag axe.
- Блокеры: нет.

## AC и evidence

| AC | Проверка | Результат | Ссылка |
| --- | --- | --- | --- |
| AC-1 C6 audit по всем требованиям с file:line, ссылками C1/C4/C5/D4 и закрытием реальных пробелов | `c6-audit.md` §1–2: keyboard/focus/labels/contrast/`aria-disabled`/`aria-describedby`/`<ol>/<time>`/axe/display H2; два реальных пробела закрыты: order detail H2 overflow RED→GREEN и buyer order detail axe 12 scans; residuals честно вынесены в §3 | pass (local) | [c6-audit.md](evidence/c6-audit.md) |
| AC-2 браузерные проверки C6 реально запущены, exit/summary записаны | `orders-states-typography.spec.ts` 40 passed (Vite dev + stubs); new `order-detail-typography.spec.ts` 60 passed; `order-detail-a11y.spec.ts` off 8 passed/4 skipped, on 4 passed; `lifecycle-a11y.spec.ts` off 4 passed/8 skipped, on 8 passed; merged axe 28+12 scans 0 violations | pass (local) | [c6-typography-run.txt](evidence/c6-typography-run.txt), [c6-red-order-detail-typography.txt](evidence/c6-red-order-detail-typography.txt), [c6-green-order-detail-typography.txt](evidence/c6-green-order-detail-typography.txt), [c6-order-detail-a11y-off.txt](evidence/c6-order-detail-a11y-off.txt), [c6-lifecycle-a11y-off.txt](evidence/c6-lifecycle-a11y-off.txt), [c6-lifecycle-a11y-on.txt](evidence/c6-lifecycle-a11y-on.txt), [c6-axe-lifecycle-summary.json](evidence/c6-axe-lifecycle-summary.json), [c6-axe-order-detail-summary.json](evidence/c6-axe-order-detail-summary.json) |
| AC-3 C7: `pnpm verify` exit 0, C-evidence C1/C4/C5/C6, preview smoke build+preview `/` `/orders` без ПДн, локальность указана | orchestrator verify на head `5ca0d61` exit 0 (web 433/API 549/shared 219/i18n 4/strict 12); C-evidence ссылками; build exit 0; preview HTTP 200 `/` `/orders`; browser smoke 320/1440 + `/orders/4242` 320@200%; явно помечено «local preview, not prod/CI» | pass (local) | [orchestrator-verify.txt](evidence/orchestrator-verify.txt), [c7-evidence.md](evidence/c7-evidence.md), [c7-preview-smoke.md](evidence/c7-preview-smoke.md), [c7-preview-http.txt](evidence/c7-preview-http.txt), [c7-preview-browser.json](evidence/c7-preview-browser.json), [c7-preview-build.txt](evidence/c7-preview-build.txt) |
| AC-4 evidence/отчёт; не выдавать за CI/прод; production только при RED | report/handoff/evidence; production diff только `break-words` в 2 H2 после RED; флаги/прод не трогались; локальные прогоны помечены local | pass | этот файл, [handoff.md](handoff.md), [evidence/](evidence/) |
| AC-5 scope/size: только owns, без deps/ослабления, prettier/diff-check, ≤1200, `<worktree>` | changed: 2 новых e2e спека + lifecycle config + 3 строки production CSS + evidence/report; deps не добавлялись; существующие тесты не менялись; prettier 0; `git diff --check` 0; size 572 additions; абс. пути sanitation | pass | [c7-prettier-check.txt](evidence/c7-prettier-check.txt), [c7-diff-check.txt](evidence/c7-diff-check.txt), [c7-size.txt](evidence/c7-size.txt) |

## TDD / RED → GREEN

- **RED (real defect):** `order-detail-typography.spec.ts` против
  немодифицированного кода: `4 failed | 56 passed` (exit 1)
  `buyer-detail`/`admin-detail` × `320 light/dark text-zoom-200`:
  `line 1 overflows right: 262.25 > 253` — H2 «Состав» шириной 195px в
  боксе 186px, переноса не было.
  Лог: [c6-red-order-detail-typography.txt](evidence/c6-red-order-detail-typography.txt).
- **Fix (minimal):** добавлен `break-words`
  (`overflow-wrap: break-word`) к H2 «Состав»:
  `apps/web/src/pages/OrderPage.tsx:538`,
  `apps/web/src/pages/AdminOrderPage.tsx:129-132`. Тексты/ключи/статусы/
  флаги/контракты не менялись.
- **GREEN:** та же спека 60/60, exit 0
  ([c6-green-order-detail-typography.txt](evidence/c6-green-order-detail-typography.txt));
  на 320@200% заголовок ломается как broken-word exception по
  `docs/design/typography.md` §5; на обычных ширинах — одна строка.
- **Coverage gap (no RED defect):** новый `order-detail-a11y.spec.ts`
  закрывает отсутствие stub-axe для buyer `/orders/:id`; flags off 8
  passed, flags on 4 passed, 12 scans 0 violations.
- **ATDD happy/error:** buyer order detail manual shipped/delivered
  (history `<ol>/<time>`, evidence, no ack flags off), flags-on manual
  ack form (4 checkboxes, disabled submit, `aria-describedby` target,
  axe); seller/admin axe остаётся в `lifecycle-a11y.spec.ts` 28 scans.
- **Existing gates:** `orders-states-typography.spec.ts` 40/40 exit 0 с
  явно залогированными known exceptions (`short-heading single final
  word`, `PBI-10 page reflow exception at 320@200%`); тесты не
  ослаблялись.

## Изменения

- `apps/web/e2e/order-detail-typography.spec.ts` (new, 288 lines) —
  display H2 gate для buyer detail «Состав», admin detail «Состав»,
  `/orders` card H2 «Заказ №4242»: 320/768/1024/1440 × light/dark +
  text-zoom-200 + page-zoom-200 720/640; route stubs, без API/DB.
- `apps/web/e2e/order-detail-a11y.spec.ts` (new, 274 lines) — axe
  320/1440 × light/dark для buyer order detail lifecycle read path
  (flags off shipped/delivered; flags on manual ack form), проверки
  `<ol>/<li>/<time>` и `aria-describedby`; 12 scans.
- `apps/web/playwright.lifecycle.config.ts` — `testMatch` + новый
  `order-detail-a11y.spec.ts` (flags-on :5174/:5175).
- `apps/web/src/pages/OrderPage.tsx:538`,
  `apps/web/src/pages/AdminOrderPage.tsx:129-132` — `break-words` на H2
  «Состав» (RED→GREEN).
- `.scrum/sprints/5/tasks/S5-1a-c6-c7/{report.md,handoff.md,evidence/}` —
  audit/логи/JSON/проверки; evidence-файлы и docs в size не входят.
- Не трогались: API, `packages/shared`, `ru.ts`, миграции,
  `openspec/specs/`, `tasks.md`, state/board/README/sprint/events, чужие
  task-папки, зависимости, флаги/prod.

## Проверки

| Команда | Exit | Вывод (хвост) |
| --- | ---: | --- |
| `pnpm --filter @localhand/web typecheck` (до финального verify) | 0 | tsc web + e2e clean |
| `orders-states-typography.spec.ts` против Vite dev `127.0.0.1:5173` (stubs) | 0 | `40 passed (44.9s)` ([c6-typography-run.txt](evidence/c6-typography-run.txt)) |
| `order-detail-typography.spec.ts` RED | 1 | 4 failed / 56 passed ([c6-red-order-detail-typography.txt](evidence/c6-red-order-detail-typography.txt)) |
| `order-detail-typography.spec.ts` GREEN | 0 | `60 passed (1.0m)` ([c6-green-order-detail-typography.txt](evidence/c6-green-order-detail-typography.txt)) |
| `order-detail-a11y.spec.ts` flags off против Vite dev :5173 | 0 | `8 passed, 4 skipped` ([c6-order-detail-a11y-off.txt](evidence/c6-order-detail-a11y-off.txt)) |
| `lifecycle-a11y.spec.ts` flags off против Vite dev :5173 | 0 | `4 passed, 8 skipped` ([c6-lifecycle-a11y-off.txt](evidence/c6-lifecycle-a11y-off.txt)) |
| `playwright test -c playwright.lifecycle.config.ts e2e/lifecycle-a11y.spec.ts e2e/order-detail-a11y.spec.ts` | 0 | `12 passed, 12 skipped` (24 admin scans + 4 buyer-ack scans) ([c6-lifecycle-a11y-on.txt](evidence/c6-lifecycle-a11y-on.txt)) |
| Merged fresh axe summaries | — | lifecycle 28 scans, order-detail 12 scans: 0 violations, 0 serious/critical |
| Orchestrator verify на head `5ca0d61` (`DATABASE_URL_TEST=…/localhand_c6_orch_test`) | 0 | typecheck/lint/format/check:public/check:i18n/test/build/openspec: web 433, API 549, shared 219, i18n 4, openspec 12/12 strict ([orchestrator-verify.txt](evidence/orchestrator-verify.txt)). Worker pre-rebase прогон сохранён как исторический [c7-verify.txt](evidence/c7-verify.txt), не head-гейт. |
| `pnpm --filter @localhand/web build` | 0 | `✓ built` ([c7-preview-build.txt](evidence/c7-preview-build.txt)) |
| Local preview HTTP smoke `curl` `/`, `/orders` | 0 | `HTTP/1.1 200 OK`, `text/html`, root div present ([c7-preview-http.txt](evidence/c7-preview-http.txt)) |
| Local preview browser smoke (Chromium, stubs) | 0 | `/` 320/1440, `/orders` 320/1440, `/orders/4242` 320@200%: 200, no console errors, base `scrollWidth=clientWidth`; H2 `textRight=229 <= boxRight=253` ([c7-preview-browser.json](evidence/c7-preview-browser.json)) |
| `pnpm exec prettier --check` (5 изменённых/новых файлов) | 0 | `All matched files use Prettier code style!` ([c7-prettier-check.txt](evidence/c7-prettier-check.txt)) |
| `git diff --check` + trailing whitespace новых спеков | 0 | clean ([c7-diff-check.txt](evidence/c7-diff-check.txt)) |
| size code+tests | — | **572 additions** / 3 tracked deletions ≤ 1200 ([c7-size.txt](evidence/c7-size.txt)) |

## T2 evidence contract

- Threat model: не меняется — новых ручек/данных/authz/PII нет.
- Contract/property: не затронуты — `packages/shared`, API и контракты
  не менялись.
- SLO/логи: не меняются — новых endpoints/путей нет.
- Mutation/SAST/alert/RUM: действующее owner-исключение до Q1.0–Q1.6;
  field RUM — owner-исключение до публичного запуска.
- Failure injection: негативный контроль RED по H2 overflow (4 падения
  до фикса) и negative-control-механика `orders-states-typography` /
  `layout.spec` сохранены; существующие тесты не ослаблялись.

## Остатки / границы (не блокеры)

- API/DB-зависимые браузерные спеки (`a11y.spec.ts`,
  `delivery-a11y.spec.ts`, `layout.spec.ts`,
  `orders-pagination*.spec.ts`, `lifecycle-flow.spec.ts`) не
  перезапускались в этой задаче — им нужен поднятый API/DB (и
  opt-in runner); в аудите приведены file:line и D4 evidence, без
  выдуманного pass.
- `order.error.title` «Заказ не загрузился» (`ru.ts:276`) на 320 base и
  768@200% переносит «не» в конец строки; исправление — NBSP в `ru.ts`,
  который вне owns → follow-up Copywriter/i18n (probe в
  `c6-typography-residual-probe.txt`).
- На `/orders/:id` 320@200% text zoom page-level `scrollWidth 363 > 320`
  из-за существующей строки итога (`OrderPage.tsx:554-558`), не H2;
  тот же PBI-10-класс exception, что в `orders-states-typography`;
  page-zoom 200 (720/640) без overflow.
- Buyer confirm flag (`VITE_BUYER_CONFIRM_DELIVERED_ENABLED`) off в
  lifecycle config и dev; CDEK two-step confirm покрыт unit-тестами и
  API-gated `a11y.spec.ts:243-341`, не новым stub-axe сканом.
- `openspec/changes/08-order-lifecycle/tasks.md` не редактировался
  (owns); координатор отмечает C6/C7 после ревью.
- D4 carrier-confirm/foreign-404, A2b/D6/D7 — вне C6/C7.

## Doc change / drift

- OpenSpec: `No spec change: tests/evidence; only minimal H2 overflow
  CSS fix (break-words) and e2e coverage; flags default off.`
- Evidence sanitation: локальные абсолютные пути заменены на `<worktree>`
  (verify log, preview server log, RED stack traces); проверка —
  `grep` пуст.
- Drift: локальные прогоны явно помечены как local dev/preview, не
  CI/прод; старые имена/будущее как текущее отсутствуют; обещания
  покрыты ссылками на тесты/логи.
