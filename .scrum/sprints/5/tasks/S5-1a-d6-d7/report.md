# Report: S5-1a-d6-d7 — D6 verify-change/ADR/runbook/docs + D7 preview smoke

> **Context:** `status: done (PR #174)` · `updated: 2026-12-18` ·
> `owner: scrum-worker` · `sprint: 5` · `task: S5-1a-d6-d7` ·
> `change: 08-order-lifecycle` · `tier: T2-путь, docs/evidence-only` ·
> `branch: task/S5-1a-d6-d7-closure` · `base: origin/main 5b833de` ·
> links: [brief](brief.md) · [handoff](handoff.md) · [evidence](evidence/) ·
> [verify-change](evidence/verify-change.md) ·
> [D7 preview smoke](evidence/d7-preview-smoke.md)

## Итог для координатора (≤ 10 строк)

- Статус: **done локально** — D6/D7 доказательства собраны; код, API,
  shared, `ru.ts`, миграции, `openspec/specs/`, state/board/README/sprint/
  events и чужие папки не трогались воркером; дрейф-правки `design.md`,
  комментарий `ru.ts`, чекбоксы C2/C3 и PR-проверки выполнены
  оркестратором (см. «Изменения»).
- D6 verify-change: **100/100 сценариев** 4 дельта-спек сопоставлены с
  реальными тестами (`base 5b833de`) в [verify-change.md](evidence/verify-change.md);
  отдельный список manual/external гейтов (legal review, live S3/AV,
  retention-срок, field RUM, dispute→change 11) — не скрытый Done.
- Дрейф-правки: `Legal source` → решение владельца 18.12.2026/D5; threat
  model — D7 preview-статус со ссылкой на evidence; runbook retention —
  устаревшая legal-строка; ADR 0008 — ссылка на rollback runbook.
- D7 preview smoke: **local built preview, не prod/CI/deploy** — изолированная
  PG18 `localhand_d6d7_smoke`, manual-only API + fake payments
  (`MANUAL_DELIVERY_API_ENABLED=true`), web build flags-on, preview :4173;
  `perf.spec.ts` exit 0, LCP `/` 632, `/checkout` 856, `/orders/:id` 1008,
  `/admin/orders/:id` 748 ms (`budget.enforced=true`); HTTP 200 `/` и `/orders`.
- C2/C3: технические срезы закрыты (S5-c-a, S5-c-b1, S5-c-b2a, S5-c-b2b-api,
  c2a/c2b, copy reviews 133/135/137, C6 audit); ссылки для чекбоксов — ниже.
- Проверки: `pnpm verify` exit 0 на изолированной PG18
  (`localhand_d6d7_worker_test`; web 433, API 549, shared 219, i18n 4,
  openspec 12/12); `openspec validate --all --strict` и `08` strict exit 0;
  `git diff --check`/`check:public` exit 0; code+tests additions = 0.
- Осталось: архивировать `08-order-lifecycle` отдельным PR оркестратора;
  чекбоксы D6/D7/C2/C3 в `tasks.md` — оркестратор; review не-автора.
- Блокеры: **нет**. Residual (честно): D4 CDEK carrier confirm в браузере —
  UI stub (backend — `delivery.e2e.db.test.ts:453`); external gates §6
  verify-change; устаревшие legal-формулировки в `design.md` и
  комментарии `ru.ts` исправлены оркестратором перед PR.

## AC и evidence

| AC | Проверка | Результат | Ссылка |
|---|---|---|---|
| AC-1 verify-change: 4 дельта-спеки → тесты/evidence, manual/external отдельно | 69 order-lifecycle + 6 delivery + 5 checkout-orders + 20 payments = 100 строк; все ссылки сверены чтением/grep (`base 5b833de`); 292 пути/строки проверены скриптом | pass | [verify-change.md](evidence/verify-change.md) |
| AC-2 дрейф-аудит и точечные правки | `spec.md` — только `Legal source` (owner-approved 18.12.2026/D5, без изменения поведения); `threat-model.md` — D7-статус → факт D4/D7 preview со ссылками на evidence; `order-lifecycle-retention.md` — устаревшая legal-строка; ADR 0008 — ссылка на `order-lifecycle-rollback.md`; D6-поля role/terms/evidence/ack/retention/rollback покрыты | pass | [verify-change.md §5](evidence/verify-change.md), `openspec/.../order-lifecycle/spec.md`, `docs/quality/threat-model.md`, `docs/stack/adr/0008-order-lifecycle.md`, `docs/stack/runbooks/order-lifecycle-retention.md` |
| AC-3 D7 preview smoke | изолированная PG18 `localhand_d6d7_smoke`; API manual-only + fake payments (`MANUAL_DELIVERY_API_ENABLED=true`, `MANUAL_EVIDENCE_FILES_ENABLED=false`); web build flags-on (ACK=true, SELLER_DELIVER=true, BUYER_CONFIRM=false, FILES=false); preview :4173; `perf.spec.ts` exit 0; LCP 632/856/1008/748 ms enforced; HTTP 200 `/` и `/orders`; явная пометка «local built preview, не prod/CI/deploy» | pass | [d7-preview-smoke.md](evidence/d7-preview-smoke.md), [d7-preview-lcp-results.json](evidence/d7-preview-lcp-results.json), [d7-perf-run.txt](evidence/d7-perf-run.txt), [d7-http.txt](evidence/d7-http.txt), [d7-web-build.txt](evidence/d7-web-build.txt), [d7-api-log.txt](evidence/d7-api-log.txt) |
| AC-4 C2/C3 evidence-ссылки | сводка ниже: S5-c-a, S5-c-b1, S5-c-b2a, S5-c-b2b-api, c2a (#135), c2b, copy reviews 133/135/137, C6 audit | pass | см. § C2/C3 |
| AC-5 `openspec validate --all --strict`, `08 --strict`, `pnpm verify` на изолированной PG18, prettier/diff-check, `check:public`, size ≤1200 | verify exit 0 (`web 433 / api 549 / shared 219 / i18n 4 / openspec 12/12`); validate all 12/12 и 08 valid; prettier check exit 0; `git diff --check` exit 0; `check:public` 1936 tracked files exit 0 (с временным staged-включением новых файлов); code+tests = 0 | pass | [verify.txt](evidence/verify.txt), [openspec-validate-all.txt](evidence/openspec-validate-all.txt), [openspec-validate-08.txt](evidence/openspec-validate-08.txt), [checks.txt](evidence/checks.txt) |
| AC-6 report/handoff/evidence; резюме ≤10 строк; без commit/push/PR/merge | этот report, `handoff.md`, `evidence/`; git branch без коммитов | pass | [report.md](report.md), [handoff.md](handoff.md), [evidence/](evidence/) |

## D6 verify-change — итог

- Полная матрица — [evidence/verify-change.md](evidence/verify-change.md):
  - `order-lifecycle`: 69/69 сценариев, включая default-off server gate
    (`env.test.ts:37-60`, `MG-BUYER-409`/`MG-SELLER-409`, `MG-AUTH-FIRST`/
    `MG-TRANSPORT-FIRST`/`MG-LIMIT-FIRST`/`MG-STRICT-BEFORE-SCOPE`,
    `MG-SELLER-SCOPE-LOST*`, `MG-REPLAY-*`), files gate/AV (`A2B-*`,
    `MG-UPLOAD-*`, `MG-PREVIEW-*`), history/authz/rate-limit/logs/cache
    (`:2024`, `:612`, `:2068`, `:2123`, helper `:272` no-store),
    retention/erasure (`order-lifecycle.retention.db.test.ts`).
  - `delivery`: 6/6; `checkout-orders`: 5/5; `payments`: 20/20.
  - 6 сценариев с явной manual/legal/external границей (не выданы за тест):
    роль платформы (copy+UI strings), условия продавца (legal/copy),
    dispute (out-of-scope change 11), legal source (external legal review),
    storage/retention (live S3 + numeric term), files gate/AV (live S3 + AV).
- Честные примечания (residual, не blocker): нет отдельного unit-теста
  прямой попытки `new→paid` (guard условный UPDATE + snapshot-тесты); в
  тесте rate-limit создания платежа нет provider-spy (429 отдаёт hook до
  handler); D4 carrier confirm в браузере — UI stub, backend — API e2e.

## D7 preview smoke — итог

- **Local built preview, не prod/CI/deploy.**
- Команды/стенд/exit — [d7-preview-smoke.md](evidence/d7-preview-smoke.md).
  Ключевое: `pnpm --filter @localhand/web build` с flags-on exit 0;
  `vite preview` на `127.0.0.1:4173`; API на `:3000` manual-only
  (`DELIVERY_PROVIDER=` unset, `/api/delivery/cities` → 502
  `delivery_unavailable`) + fake payments; `MANUAL_DELIVERY_API_ENABLED=true`.
- `PLAYWRIGHT_BASE_URL=http://127.0.0.1:4173 pnpm --filter @localhand/web
  exec playwright test e2e/perf.spec.ts` → **exit 0, 1 passed (25.7s)**.
- LCP (lab, CDP Slow 4G + 4x CPU, 5 runs, `enforced: true`):
  `/` 632 ms, `/checkout` 856 ms, `/orders/:id` 1008 ms,
  `/admin/orders/:id` 748 ms — все < 2500 ms; страницы измерены на
  manual-lifecycle fixture (track → `seller_reported` → buyer ack).
- HTTP smoke: `GET /` и `GET /orders` → оба 200 `text/html`, 1197 bytes,
  `<div id="root">`; флаги on подтверждены строками в собранном бандле.
- Логи обезличены: `<worktree>`/`<host>`/`<lan-ip>`; секреты не
  записывались; PII/телефонов в evidence нет.

## C2/C3 evidence-ссылки (для чекбоксов tasks.md — правит оркестратор)

| Пункт tasks.md | Evidence |
| --- | --- |
| C2 ключи `order.status.shipped/delivered`, `order.lifecycle.*`, copy review не-автора, slop/motif | [S5-c-a report](../S5-c-a/report.md) (labels/history/buyer read; `copy-review.md`, `slop.txt`, `motif.txt`; PR #123); [S5-c-b1 report](../S5-c-b1/report.md) (32 значения, copy review, `copy-decisions.md` C-B1); [S5-c-b2a report](../S5-c-b2a/report.md) (ship copy review REQUEST_CHANGES закрыт; `Text: …/S5-c-b2a/evidence/copy-review.md`); copy reviews [133](../../../../reviews/133-c1-copy.md), [135](../../../../reviews/135-c2a-copy.md), [137](../../../../reviews/137-c2b-copy.md) — все APPROVE, P1/P2 0; [S5-1a-c4 report](../S5-1a-c4/report.md) (`SELLER_ACK_POLICY` 18.12.2026, PR #167) |
| C3 buyer `/orders/:id` (badge, track, confirm только carrier delivered/не manual, manual hint, «Доставка продавцом», safe wording, buyer ack 3 scope + version/hash/timestamp, evidence read, history `<ol>/<time>`, 401/404/409/429/loading/error, aria-live) | [S5-c-a report](../S5-c-a/report.md) (badge/track/manual hint/history/safe wording; тесты `OrderPage.test.tsx:189`, `:359`, `:671`, `:1228`, `:1470`); [S5-c-b1 report](../S5-c-b1/report.md) (confirm только CDEK delivered/manual hint; buyer ack 3 scope + optional; evidence read; 401/404/409/429; `OrderPage.test.tsx:530`, `:557`, `:579`, `:612`, `:671`, `:803`, `:889`, `:945`, `:981`); [S5-1a-c2a report](../S5-1a-c2a/report.md) (PR #135); [S5-1a-c2b report](../S5-1a-c2b/report.md) (files UI, copy/security review 137); [S5-c-b2b-api report](../S5-c-b2b-api/report.md) (server default-off gate, PR #129); [S5-1a-c6-c7 report](../S5-1a-c6-c7/report.md) + [c6-audit](../S5-1a-c6-c7/evidence/c6-audit.md) (40 axe scans 0 violations, typography 60/60); [S5-1a-c4 report](../S5-1a-c4/report.md) (seller ack/actions, PR #167); [S5-1a-d4 report](../S5-1a-d4/report.md) / [S5-1a-d4b report](../S5-1a-d4b/report.md) (browser manual flow, 404/history/evidence retry, a11y) |

## Проверки

| Команда | Exit | Вывод (хвост) | Ссылка |
|---|---:|---|---|
| `NODE_ENV=test DATABASE_URL=…/localhand_d6d7_smoke pnpm --filter @localhand/api db:migrate` | 0 | миграции применены | [d7-migrate.txt](evidence/d7-migrate.txt) |
| `VITE_… pnpm --filter @localhand/web build` | 0 | `✓ built in 596ms` | [d7-web-build.txt](evidence/d7-web-build.txt) |
| `PLAYWRIGHT_BASE_URL=http://127.0.0.1:4173 pnpm --filter @localhand/web exec playwright test e2e/perf.spec.ts` | 0 | `1 passed (25.7s)`; LCP 632/856/1008/748 ms | [d7-perf-run.txt](evidence/d7-perf-run.txt), [d7-preview-lcp-results.json](evidence/d7-preview-lcp-results.json) |
| `curl` `/` и `/orders` на preview | 0 | оба HTTP 200 | [d7-http.txt](evidence/d7-http.txt) |
| `DATABASE_URL_TEST=…/localhand_d6d7_worker_test pnpm verify` | 0 | web 433 / api 549 / shared 219 / i18n 4; openspec 12/12; check:public 1920 tracked | [verify.txt](evidence/verify.txt) |
| `openspec validate --all --strict` | 0 | `Totals: 12 passed, 0 failed` | [openspec-validate-all.txt](evidence/openspec-validate-all.txt) |
| `openspec validate 08-order-lifecycle --strict` | 0 | `Change '08-order-lifecycle' is valid` | [openspec-validate-08.txt](evidence/openspec-validate-08.txt) |
| `prettier --check` (owned files) / `git diff --check` / `check:public` | 0/0/0 | Prettier OK; diff-check clean; `Public repo check: 1936 tracked files` | [checks.txt](evidence/checks.txt) |
| Orchestrator `pnpm verify` на изолированной PG18 (`localhand_d6d7_orch_test`) | 0 | web 433 / API 549 / shared 219 / i18n 4, strict 12/12; после drift-правок и переименования логов | [orchestrator-verify.txt](evidence/orchestrator-verify.txt) |
| size (code+tests) | — | **0 additions** (только docs/evidence + 1 комментарий `ru.ts`; лимит 1200) | [checks.txt](evidence/checks.txt) |

## Изменения (docs/evidence only)

- `.scrum/sprints/5/tasks/S5-1a-d6-d7/{brief,report,handoff}.md`, `evidence/**`.
- `openspec/changes/archive/2026-12-18-08-order-lifecycle/specs/order-lifecycle/spec.md` —
  `Legal source` (без изменения поведения).
- `docs/quality/threat-model.md` — D7 preview-статус со ссылками на D4/D7
  evidence.
- `docs/stack/runbooks/order-lifecycle-retention.md` — legal-строка под
  решение 18.12.2026/D5.
- `docs/stack/adr/0008-order-lifecycle.md` — ссылка на
  `docs/stack/runbooks/order-lifecycle-rollback.md`.
- Оркестратор перед PR (дрейф вне owns): `openspec/changes/archive/2026-12-18-08-order-lifecycle/design.md`
  (`Legal source` под owner-approved 18.12.2026/D5), комментарий
  `packages/i18n/src/resources/ru.ts` (без изменения значений и ключей),
  `tasks.md` — чекбоксы C2/C3 и legal-строка D5; D6/D7 отмечаются в
  archive-PR после архива. Логи D7 переименованы в `d7-api-log.txt`/
  `d7-preview-log.txt` (`.log` в `.gitignore`).

## Residual / blocker

- Блокеров нет.
- Residual: D4 carrier confirm в браузере — UI stub
  (`order-detail-lifecycle-residual.spec.ts:175`), backend carrier confirm —
  `delivery.e2e.db.test.ts:453`; external gates из §6 verify-change
  (legal review, live S3/AV, retention-срок, field RUM); примечания
  verify-change §6 п.8 (`new→paid` unit-тест, rate-limit provider-spy).
- D4 P3 `OrderPage` duplicate key исправлен в C5 (не residual).
