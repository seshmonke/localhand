# Report: S5-1a-d4b — D4 browser e2e residual

> **Context:** `status: done (local branch, no commit/PR)` · `updated: 2026-12-18` ·
> `owner: scrum-worker` · `sprint: 5` · `task: S5-1a-d4b` ·
> `change: 08-order-lifecycle` · `tier: T2-путь, tests/evidence only` ·
> `branch: task/S5-1a-d4b-browser` · `base: 1535864` ·
> links: [brief](brief.md) · [handoff](handoff.md) · [evidence](evidence/) ·
> [spec](../../../../../openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md) ·
> [D4 slice](../S5-1a-d4/report.md)

## Итог для координатора (≤ 10 строк)

- Статус: **done локально** — новый route-stub Playwright spec покрывает
  D4 residual; production-код, API/DB, флаги по умолчанию, `ru.ts` и
  `openspec/specs/` не менялись; без commit/push/PR/merge.
- `apps/web/e2e/order-detail-lifecycle-residual.spec.ts`: 6 tests — CDEK
  carrier buyer confirm (two-step, пустой POST, read-only, refetch
  order/events), `in_transit` guard, DOM history `<ol>/<li>/<time>`
  порядок/роли, buyer+seller foreign 404, manual evidence retry 500→200 с
  clean preview.
- Реальный прогон Vite dev :5173 + Chromium: **6 passed, exit 0**
  ([лог](evidence/e2e-residual-run.txt)); negative control flags-off:
  2 expected failed / 4 passed; default flags-off suite: 4 passed / 2
  skipped, exit 0.
- Проверки: `pnpm verify` exit 0; prettier/diff-check clean; size **443**
  additions (≤1200); абсолютные пути в evidence → `<worktree>`.
- Doc change: только D4-пункт `docs/quality/threat-model.md` со ссылкой на
  новый спек; OpenSpec: `No spec change: tests/evidence only`.
- Блокеры: нет. Residual: это UI-stub browser слой; backend carrier confirm
  остаётся в API e2e `apps/api/src/delivery/delivery.e2e.db.test.ts:453`,
  не подменяется; preview LCP — из D4-среза
  (`../S5-1a-d4/evidence/preview-lcp-results.json`).

## AC и evidence

| AC | Проверка | Результат | Ссылка |
|---|---|---|---|
| AC-1 новые сценарии | `order-detail-lifecycle-residual.spec.ts`: 6 tests (CDEK confirm 2-step/empty POST/read-only/refetch; in_transit hint/no button; buyer+seller 404 no data/actions; DOM history OL/LI/TIME order+roles; evidence 500→200 retry+preview, no storageKey/PII) | pass | [run](evidence/e2e-residual-run.txt) |
| AC-2 реальный прогон Vite 5173 + Chromium | Vite `:5173 --strictPort --bypass-lock` + `VITE_BUYER_CONFIRM_DELIVERED_ENABLED=true`, `LIFECYCLE_UI_FLAGS=on playwright test e2e/order-detail-lifecycle-residual.spec.ts`; exit 0, 6 passed (9.5s); default flags-off 4 passed/2 skipped; C6/typography не перезапускались (уже main) | pass | [summary](evidence/e2e-residual-summary.md), [exit](evidence/e2e-residual-exit.txt), [default](evidence/e2e-residual-default-flags-off.txt) |
| AC-3 evidence/отчёт | report/handoff/evidence; явно указан UI-stub слой без API/DB; backend carrier confirm — `delivery.e2e.db.test.ts:453`; preview LCP — D4 evidence | pass | [evidence/](evidence/), [D4 LCP](../S5-1a-d4/evidence/preview-lcp-results.json) |
| AC-4 threat model D4-срез | добавлена ссылка на `order-detail-lifecycle-residual.spec.ts` в D4 browser-пункт, формулировка residual/API e2e | pass | [threat-model](../../../../../docs/quality/threat-model.md) |
| AC-5 `pnpm verify`/prettier/diff/size | `DATABASE_URL_TEST=…/localhand_d4b_test pnpm verify` exit 0; prettier check exit 0; `git diff --check` exit 0; 443 additions ≤ 1200; существующие тесты не ослаблены | pass | [verify](evidence/verify.txt), [prettier](evidence/prettier-check.txt), [diff](evidence/diff-check.txt), [size](evidence/size.txt) |
| AC-6 doc/spec | threat model D4-ссылка; `No spec change: tests/evidence only` | pass | [report](report.md) |

## TDD / ATDD

- Production-код не менялся: слайс — тесты, evidence и одна doc-ссылка.
- RED negative control: flags-off Vite + `LIFECYCLE_UI_FLAGS=on` → 2
  flags-on теста падают по ожидаемой причине (нет региона «Получение»),
  4 response-независимых проходят — тест не тавтологичен
  ([red](evidence/red-flags-off-confirm.txt)).
- GREEN: flags-on Vite (`VITE_BUYER_CONFIRM_DELIVERED_ENABLED=true`) → тот
  же спек 6/6 passed, exit 0
  ([green](evidence/e2e-residual-run.txt)).
- ATDD happy/error: CDEK delivered two-step confirm → empty POST → read-only
  + refetch; `in_transit` guard без кнопки/POST; 404 без утечки данных и
  действий; evidence 500 → error/retry → 200 clean preview.
- Default flags-off совместимость: `LIFECYCLE_UI_FLAGS` не задан → 2 flags-on
  skipped, 4 passed, exit 0 (default `test:e2e` не ломается).
- Backend carrier confirm уже покрыт API e2e
  (`apps/api/src/delivery/delivery.e2e.db.test.ts:453`), browser stub его не
  подменяет.

## Изменения

- `apps/web/e2e/order-detail-lifecycle-residual.spec.ts` (новый, 443 строки):
  route stubs без API/DB; общие фикстуры/хелперы внутри спека; импорт
  `STUB_ORDER_ID` и `BASE_URL`.
- `docs/quality/threat-model.md`: только D4 browser-пункт — ссылка на новый
  спек и уточнение границы «UI stub / API e2e».
- `.scrum/sprints/5/tasks/S5-1a-d4b/{report.md,handoff.md,evidence/}`.
- Контракты/схема/миграции/зависимости: не менялись.

## Проверки

| Команда | Exit | Вывод (хвост) |
|---|---:|---|
| `LIFECYCLE_UI_FLAGS=on pnpm --filter @localhand/web exec playwright test e2e/order-detail-lifecycle-residual.spec.ts` (flags-on Vite :5173) | 0 | 6 passed (9.5s) |
| flags-off Vite :5173 + `LIFECYCLE_UI_FLAGS=on` (negative control) | 1 | 2 failed (expected), 4 passed |
| flags-off Vite :5173, `LIFECYCLE_UI_FLAGS` unset | 0 | 4 passed, 2 skipped |
| `DATABASE_URL_TEST=postgres://localhand@127.0.0.1:55482/localhand_d4b_test pnpm verify` | 0 | typecheck/lint/format/check:public/check:i18n/test/build/openspec 12/12 |
| `pnpm exec prettier --check apps/web/e2e/order-detail-lifecycle-residual.spec.ts docs/quality/threat-model.md` | 0 | All matched files use Prettier code style |
| `git diff --check` | 0 | clean |
| size | — | 443 additions (limit 1200) |

## T2 / безопасность

- Новых ручек, DTO, данных, миграций, SLO/логики нет; контракты/property/
  SLO не меняются; owner-исключение mutation/SAST/RUM — как в D4-срезе.
- Route stubs используют только вымышленные данные; evidence не содержит
  storage key/sha256/actor/PII (проверка в DOM и сети); внешних запросов
  нет (`network.foreign` пуст в каждом тесте); `storageKey`/`sha256` не
  попадают в DOM; preview URL только `https:`.
- Threat model D4-пункт обновлён ссылкой на спек; backend carrier confirm не
  подменяется browser-stub-ом.

## Doc change и drift

- Host-файл: `docs/quality/threat-model.md` — только D4 browser-пункт.
- OpenSpec: `No spec change: tests/evidence only; поведение и флаги по
  умолчанию не меняются.`
- Stale claims: исправлено «Вне среза: carrier buyer confirm в браузере,
  404» внутри D4-пункта — теперь это route-stub слой, backend остаётся API
  e2e.
- Обещание теста: ссылки на `order-detail-lifecycle-residual.spec.ts:175`,
  `:267`, `:288`, `:322`, `:354`, `:381` и API e2e
  `delivery.e2e.db.test.ts:453`.
- Старые имена/будущее как текущее: none.

## Handoff

- Следующий шаг: review не-автора, затем PR/merge train (оркестратор).
- Грабли: `VITE_BUYER_CONFIRM_DELIVERED_ENABLED` — compile-time env Vite;
  для flags-on тестов Vite :5173 запускается с ним, Playwright — с
  `LIFECYCLE_UI_FLAGS=on`; при обычном flags-off Vite эти 2 теста skip.
- Открытые треды: `#task-S5-1a-d4b` (review/PR); `#spec` — не требуется.
- Блокеры: нет.
