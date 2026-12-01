# Report: S5-1a D4 — browser e2e/a11y manual deliver + preview

> **Context:** `status: done (local branch, no PR)` · `updated: 2026-12-02` ·
> `owner: scrum-worker` · `sprint: 5` · `task: S5-1a-d4` ·
> `change: 08-order-lifecycle` · `tier: T2-путь, tests/evidence only` ·
> `branch: task/S5-1a-d4-e2e` · `base: fb0af19` · `head: e0a1b8c` +
> evidence/hardening commit · links: [brief](brief.md) · [handoff](handoff.md) ·
> [evidence](evidence/) ·
> [spec](../../../../../openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md)

## Итог для координатора (≤ 10 строк)

- Статус: **done локально** — browser e2e/axe/perf готовы, без
  push/PR/merge; продуктовый код, server behavior и defaults флагов не
  менялись.
- Manual deliver e2e (реальный API/DB, manual-only стек): track → ship
  (`seller_reported`) → buyer ack по `BUYER_TERMS_POLICY` → seller ack →
  `delivered`/read-only; 401/409/429; keyboard/focus; без S3/внешней сети.
- Permanent axe в repo: flags off/on, waiting/ready/pending/error,
  files track/receipt, 320/1440 light/dark — **28 scans, 0
  serious/critical, 0 violations**; dark реально через `data-theme`.
- Preview LCP enforced: `/` 576, `/checkout` 740, `/orders/:id` 924,
  `/admin/orders/:id` 672 ms (< 2500). Bundle delta vs `fb0af19`:
  **0 B** (10/10 файлов, sha256 совпадают).
- Проверки: `pnpm verify` exit 0; lifecycle suite 14 passed/4 skipped;
  flags-off axe 4 passed/8 skipped; size 1062 additions code+tests.
- Осталось: ревью не-автора, PR/merge train; legal/AV/retention OPEN;
  CDEK carrier `delivered` — residual (fake provider не даёт по HTTP);
  React duplicate key P3 в `OrderPage` найден тестом, не чинился (вне
  скоупа).
- Блокеры: нет для D4. Флаги включать только после legal + закрытия D4
  ревью.

## AC и evidence

| AC | Проверка | Результат | Ссылка |
|---|---|---|---|
| E2E manual deliver: API setup paid → manual ship/track → `seller_reported`, buyer ack (BUYER policy), flags on; UI `/admin/orders/:id` track + seller ack → delivered/read-only; без S3/сети | `lifecycle-flow.spec.ts` test 1: ручной трек через форму (Enter), ship (Space), 3 buyer ack с `BUYER_TERMS_VERSION/HASH`, seller track ack (Enter) → success focus, `delivered`, actions исчезают; API order/events проверены; 0 foreign requests, 0 upload-url | pass | [e2e-lifecycle-run-final.txt](evidence/e2e-lifecycle-run-final.txt) |
| 401/409/429 UI states: session expired, buyer ack missing, rate limit; focus/aria-live; no false success | 409 реальный `acknowledgment_required` → role=alert, retry после API ack; 429 реальный (30/min bucket) → alert, order остаётся shipped; 401 seller (real cookie clear + click) → `SessionExpiredState`/«Войти»; 401 buyer ack (scoped route) → inline «Сессия истекла», без success | pass | [e2e-lifecycle-run-final.txt](evidence/e2e-lifecycle-run-final.txt) |
| Permanent axe: lifecycle admin flags off/on, manual form waiting/ready/error, 320/1440 light/dark, 0 serious/critical; spec в repo | `lifecycle-a11y.spec.ts`: flags off 4 scans; flags on waiting/ready/pending/error 16; files on track/receipt 8; theme через `data-theme`; 28 scans, 0 violations | pass | [axe-summary.txt](evidence/axe-summary.txt), [flags on](evidence/axe-flags-on-summary.json), [flags off](evidence/axe-flags-off-summary.json) |
| Keyboard/focus: Tab/Shift+Tab, Enter/Space, focus after success/removal; files off track only; files on file input (mock upload) без S3 | Tab/Shift+Tab в manual form, Enter submit; Space ship; Tab/Space 3 ack + Enter; Space seller ack + Enter deliver; success notice `toBeFocused` после исчезновения действий; files off — 0 radio/file/upload; files on — radio/квитанция/file + mock upload-url→PUT→deliver body | pass | [e2e-lifecycle-run-final.txt](evidence/e2e-lifecycle-run-final.txt), [network-s3.txt](evidence/network-s3.txt) |
| Preview LCP <2500 на изменённых страницах, bundle delta в бюджете; или owner-exception | Preview flags-on build, manual-only API: 576/740/924/672 ms, `budget.enforced=true`; bundle 0 B vs base (sha256 identical); no exception needed | pass | [preview-lcp-results.json](evidence/preview-lcp-results.json), [bundle-delta.txt](evidence/bundle-delta.txt) |
| `pnpm verify`, e2e target зелёные; evidence/report/handoff; no test weakening; size ≤1200 | verify exit 0; lifecycle suite 14 pass; axe off 4 pass; size 1062/19; diff-check clean | pass | [verify.txt](evidence/verify.txt), [size.txt](evidence/size.txt), [diff-check.txt](evidence/diff-check.txt) |

## Test-first / RED-GREEN

Продуктовый код в D4 не менялся: слайс — тесты и evidence. RED —
негативный контроль того, что спеки ловят выключенный флаг, а не
тавтологичны:

- RED flow: flags-off Vite :5174 + `LIFECYCLE_UI_FLAGS=on` →
  первый test падает на отсутствующей buyer ack секции
  ([red-flags-off-flow.txt](evidence/red-flags-off-flow.txt)).
- RED axe: flags-off :5174 + `LIFECYCLE_UI_FLAGS=on` → 4 flags-on теста
  падают на отсутствующей «Завершение доставки»
  ([red-flags-off-axe.txt](evidence/red-flags-off-axe.txt)).
- GREEN: lifecycle config с flags on → `lifecycle-flow` 6/6,
  `lifecycle-a11y` flags-on 8 tests/24 scans; logs
  [e2e-lifecycle-run-final.txt](evidence/e2e-lifecycle-run-final.txt).
- ATDD happy: paid manual order → track → ship → buyer ack → seller ack →
  delivered/read-only.
- ATDD error: 409 без buyer ack, 429 rate limit, 401 session expired —
  без success notice и без смены статуса заказа.

Ранее в тестах были две ошибки автора (слишком широкий network-фильтр и
гонка при clearCookies), исправлены до commit; см.
[flake-notes.txt](evidence/flake-notes.txt).

## Изменения

- `apps/web/e2e/lifecycle-flow.spec.ts` — реальный manual deliver flow:
  keyboard/focus, BUYER/SELLER policy assertions, 401/409/429,
  files-off network guard, files-on mock upload.
- `apps/web/e2e/lifecycle-a11y.spec.ts` — постоянный axe flags off/on,
  waiting/ready/pending/error, files track/receipt, 320/1440
  light/dark; реальная смена темы через `data-theme`.
- `apps/web/e2e/lifecycle-helpers.ts` — API setup (paid order без
  delivery, manual track, ship, buyer ack), проверки order, rate-limit
  exhaustion.
- `apps/web/e2e/lifecycle-stubs.ts` — seller admin stubs для axe/fille
  on; без API/DB.
- `apps/web/playwright.lifecycle.config.ts` — Vite :5174 files off /
  :5175 files on с lifecycle flags, `test:e2e:lifecycle`.
- `apps/web/e2e/perf.spec.ts` — LCP теперь и `/admin/orders/:id`,
  поддержка delivery-on и manual-only стека.
- `apps/web/e2e/README.md`, `apps/web/package.json`,
  `apps/web/tsconfig.e2e.json` — запуск/доки/типы.
- Продуктовый код, `apps/api`, `packages`, `openspec/specs`, флаги
  default, archive 08/legal/11 — **не трогались**.

## Проверки

| Команда | Exit | Вывод |
|---|---:|---|
| `pnpm verify` | 0 | typecheck/lint/format/check:public/check:i18n/test/build/openspec 12/12 |
| `pnpm --filter @localhand/web test:e2e:lifecycle` | 0 | **14 passed, 4 skipped** (flow 6 + axe flags-on 8) |
| flags-off axe (`playwright test lifecycle-a11y.spec.ts`) | 0 | **4 passed, 8 skipped** |
| preview perf (`PLAYWRIGHT_BASE_URL=:4173`) | 0 | 576/740/924/672 ms, enforced |
| perf delivery-on branch (dev info) | 0 | 1 passed: paid delivery order + admin manual-track form, no gate on dev |
| `git diff --check fb0af19..HEAD` | 0 | clean |
| size (code+tests) | — | **1062 additions / 19 deletions** (≤1200) |

## Security review 139 follow-up

- P3 PII screenshots: `evidence/screens/` удалены из working tree и из
  коммита; explicit `page.screenshot()` также убран из flow spec, чтобы
  успешный прогон не создавал PNG с телефонами. PNG не проверяются
  `check:public`, поэтому в evidence остаются только логи/JSON.
- files-on: mock PUT теперь проверяет отсутствие `Cookie` и
  `Authorization`, не только `Content-Type`/длину.
- files-off: flow проверяет отсутствие `input[type="file"]` (и radio),
  помимо отсутствия upload-url.
- Foreign-order/IDOR/cancel browser-case не входит в D4: это residual,
  owner — API/authz tests; D4 доказывает только own-order действия.
- `pnpm check:public` 1460 tracked files exit 0; `git diff --check`
  exit 0.

## Найденное вне скоупа

- **P3 (не чинилось, продуктовый код вне D4):** на buyer order page
  `OrderPage.tsx:651-657` два соседних элемента
  `<BuyerDeliveryActions key={order.id}>` и
  `<ManualDeliveryAck key={order.id}>` имеют одинаковый key; React
  пишет `Encountered two children with the same key, <orderId>` на
  manual shipped заказе. Видно в логах lifecycle run. Нужен отдельный
  bugfix PBI (ключи не по order id).
- CDEK carrier `delivered` по HTTP через fake provider недоступен;
  UI-only stub в `delivery-flow.spec.ts` + API e2e
  `delivery.e2e.db.test.ts` остаются. D4 residual, не подменяли.
- Foreign-order IDOR/cancel: browser-case не входит в D4; проверки
  чужого заказа остаются за API/authz tests (owner), residual.
- 200% zoom/SR из C2b debt не входили в AC D4; остаются a11y-pass.
- Files-on real S3/AV/retention — server/legal PBI; D4 проверяет UI mock.

## Doc change

- `apps/web/e2e/README.md`: manual-only API prerequisite,
  `test:e2e:lifecycle`, axe/perf coverage, CDEK residual.
- OpenSpec: `No spec change: test/evidence only; behavior and flags
  default unchanged.`

## Drift / trace

- Task → change `08-order-lifecycle` → evidence logs → local commits;
  PR/review/archive — следующий шаг оркестратора.
- Host docs не описывают будущее как текущее; флаги default off и
  legal OPEN не выданы за финал.
- Evidence: абсолютные локальные пути заменены на `<worktree>`/
  `<base-worktree>` для публичного репозитория; exit-коды сохранены.
