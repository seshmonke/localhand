# Handoff: S5-1a-d6-d7 — D6 verify-change/ADR/runbook/docs + D7 preview smoke

> **Context:** `status: done (local, no commit/PR)` · `updated: 2026-12-18` ·
> `owner: scrum-worker` · `sprint: 5` · `task: S5-1a-d6-d7` ·
> `change: 08-order-lifecycle` · `branch: task/S5-1a-d6-d7-closure` ·
> `base: origin/main 5b833de`

## Read-back (до первой правки)

**Понял:** задача docs/evidence-only для закрытия D6 (ручной verify-change
по 4 дельта-спекам change `08-order-lifecycle`, дрейф-правки `Legal
source`/threat-model D7-статус/ADR/runbook только при реальном пробеле) и
D7 (локальный preview smoke на собранном web-бандле с изолированной PG18
и manual-only API + fake payments). Плюс сводка C2/C3 evidence-ссылок, AC-5
проверки (`openspec validate --all --strict`, `pnpm verify` на изолированной
БД, prettier/diff-check/check:public, size) и AC-6 артефакты. Без
изменения поведения/кода/флагов, без commit/push/PR/merge.

**Делаю:**
1. Собираю реальную verify-change таблицу: каждый сценарий 4 дельта-спек
   (`order-lifecycle`, `delivery`, `checkout-orders`, `payments`) →
   конкретный тест `file:line`/точное имя test (проверено grep/чтением
   текущего дерева `5b833de`) либо ручное/external evidence; отдельный
   список внешних гейтов (live S3/AV, legal review, field RUM и т.п.).
2. Дрейф-правки: `Legal source` в
   `openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md`
   (owner-approved 18.12.2026/D5, не оферта, без изменения поведения);
   `docs/quality/threat-model.md` — строка «preview-прогон D4/D7 остаётся
   открытым» → факт smoke со ссылкой на evidence; ADR 0008/runbooks —
   только недостающие ссылки/строки.
3. D7: изолированная PG18 БД `localhand_d6d7_smoke` на 127.0.0.1:55482;
   API manual-only + fake payments (`MANUAL_DELIVERY_API_ENABLED=true`, без
   реальных SMS/S3); web build с lifecycle flags on
   (`VITE_MANUAL_DELIVERY_ACK_ENABLED=true`,
   `VITE_SELLER_DELIVER_ACTIONS_ENABLED=true`,
   `VITE_BUYER_CONFIRM_DELIVERED_ENABLED=false`,
   `VITE_MANUAL_EVIDENCE_FILES_ENABLED=false`) + preview :4173;
   `perf.spec.ts` с `PLAYWRIGHT_BASE_URL=http://127.0.0.1:4173`; HTTP 200
   `/` и `/orders`; raw JSON/логи/exit в `evidence/`, пометка «local built
   preview, не prod/CI/deploy», без абсолютных путей/PII.
4. C2/C3: сводка ссылок (S5-c-a, S5-c-b1, S5-c-a..., c2a PR #135, c2b,
   copy reviews 133/135/137, C6 audit, c2b-api/b2a) в `report.md`.
5. AC-5: `openspec validate --all --strict`, `openspec validate
   08-order-lifecycle --strict`, `pnpm verify` с
   `DATABASE_URL_TEST=…/localhand_d6d7_worker_test`, prettier/diff-check,
   `check:public`, size (код не меняется).
6. Пишу `report.md`, `handoff.md`, `evidence/**`, возвращаю резюме ≤10
   строк и ссылки.

**Не трогаю:** production-код/API/shared/`ru.ts`/миграции/
`openspec/specs/`/`tasks.md`/state/board/README/sprint/events/чужие
task-папки/зависимости; не коммичу/пушу/PR/merge; не архивирую change 08;
не выдаю отсутствующие тесты за покрытие (честный blocker/residual).

**Стоп-условие:** сценарий без теста/доказательства, который нельзя
закрыть в этом слайсе → blocker в report, не выдумывать; стек/браузер не
поднимается или падает не по ожидаемой причине → blocker/residual, не
выдавать pass; нужны правки production-кода шире дрейф-строк → стоп,
вопрос оркестратору; 3 неудачи подряд → стоп.

## Ход работы

- D6: собран [verify-change.md](evidence/verify-change.md) — 100/100
  сценариев (69 `order-lifecycle`, 6 `delivery`, 5 `checkout-orders`,
  20 `payments`), все ссылки сверены с текущим деревом (`base 5b833de`);
  manual/external гейты вынесены отдельным списком (§6), не скрытый Done.
- Дрейф-правки (docs-only, поведение не менялось):
  - `openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md` —
    `Legal source` приведён к решению владельца 18.12.2026/D5.
  - `docs/quality/threat-model.md` — D7 preview-статус → факт D4/D7 preview
    со ссылками на evidence; field p75 — внешний гейт.
  - `docs/stack/runbooks/order-lifecycle-retention.md` — устаревшая
    legal-строка приведена к D5.
  - `docs/stack/adr/0008-order-lifecycle.md` — добавлена ссылка на
    `docs/stack/runbooks/order-lifecycle-rollback.md`.
- D7: [d7-preview-smoke.md](evidence/d7-preview-smoke.md) — **local built
  preview, не prod/CI/deploy**; PG18 `localhand_d6d7_smoke`; API manual-only
  + fake payments; build flags-on exit 0; preview :4173; `perf.spec.ts`
  exit 0 (1 passed, 25.7s), LCP 632/856/1008/748 ms enforced; HTTP 200 `/` и
  `/orders`; логи засанитизированы.
- Проверки: `DATABASE_URL_TEST=…/localhand_d6d7_worker_test pnpm verify`
  exit 0 (web 433, API 549, shared 219, i18n 4, openspec 12/12);
  `openspec validate --all --strict` 12/12 и `08 --strict` valid;
  `git diff --check` exit 0; `check:public` 1934 tracked files exit 0;
  prettier --check owned files exit 0; code+tests additions = 0.
- C2/C3 ссылки — в [report.md](report.md) (таблица для чекбоксов tasks.md).
- Вне owns, не трогалось: `design.md:499-500` и комментарий
  `packages/i18n/src/resources/ru.ts:475-477` с устаревшей формулировкой
  legal review OPEN; `tasks.md`/архив change 08 — оркестратор.

## Открытые пункты

- Блокеров нет.
- Следующий шаг: review не-автора → PR/merge train; затем архив
  `08-order-lifecycle` отдельным PR оркестратора; чекбоксы D6/D7/C2/C3 в
  `tasks.md` — оркестратор.
- Грабли: Vite-флаги compile-time — для D7 web собран с flags-on
  (`VITE_MANUAL_DELIVERY_ACK_ENABLED=true`,
  `VITE_SELLER_DELIVER_ACTIONS_ENABLED=true`); preview проксирует `/api`
  на `localhost:3000`; API для manual-only стека — с пустым
  `DELIVERY_PROVIDER` (иначе `deliveryProviderAvailable` вернёт true и
  `perf.spec`/lifecycle-helpers уйдут в delivery-ветку); `pnpm verify`
  требует БД с `_test` в имени.
- Residual: external gates §6 verify-change (legal review, live S3/AV,
  retention-срок, field RUM, dispute → change 11); D4 carrier confirm в
  браузере — UI stub, backend — `delivery.e2e.db.test.ts:453`;
  `new→paid` unit-тест и rate-limit provider-spy — примечания §6 п.8.
