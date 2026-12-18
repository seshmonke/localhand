# Handoff: S5-1a-c6-c7 — C6 a11y/typography + C7 preview smoke

> **Context:** `status: done (head 5ca0d61; review pending)` · `updated: 2026-12-18` ·
> `owner: scrum-worker` · `sprint: 5` · `task: S5-1a-c6-c7` ·
> `change: 08-order-lifecycle` · `branch: task/S5-1a-c6-c7-a11y` ·
> `base: origin/main 09adefb` · `head: 5ca0d61` ·
> links: [brief](brief.md) · [report](report.md) · [evidence](evidence/) ·
> [C6 audit](evidence/c6-audit.md) · [C7 evidence](evidence/c7-evidence.md) ·
> [preview smoke](evidence/c7-preview-smoke.md) ·
> [tasks 08](../../../../../openspec/changes/08-order-lifecycle/tasks.md) ·
> [typography](../../../../../docs/design/typography.md) ·
> [DoD](../../../../../docs/quality/dod.md)

## Read-back (записан до первой правки)

**Понял:** закрываю C6 (a11y/typography) и C7 (verify + C-evidence +
preview smoke) change `08-order-lifecycle` в test/evidence-only режиме;
production-код не меняю без реального RED-дефекта; локальные прогоны не
выдаю за CI или прод.

**Делаю:**
- `evidence/c6-audit.md` по всем требованиям C6 (keyboard, focus, labels,
  contrast, `aria-disabled`/`aria-describedby`, `<ol>/<time>` в истории,
  axe 320/1440 light/dark, display-типографика H2/CTA по
  `docs/design/typography.md`) с file:line и ссылками на существующие
  тесты/evidence (C1/C4/C5/D4, `a11y.spec.ts`, `delivery-a11y.spec.ts`,
  `layout.spec.ts`, `orders-states-typography.spec.ts`);
- реальные браузерные проверки: `orders-states-typography.spec.ts` против
  Vite dev с route stubs (320/768/1024/1440, light/dark, 200% text/page);
  доступные axe/lifecycle specs или честная ссылка на D4 evidence с
  границей;
- новые тесты/минимальный production-фикс только на реальные пробелы C6
  (например, order detail H2/CTA/200%, если не покрыто), с RED→GREEN;
- `pnpm verify` (exit 0), C-evidence ссылками C1/C4/C5/C6;
- локальный preview smoke: `pnpm --filter @localhand/web build` +
  `preview` на 127.0.0.1:4173 + HTTP/браузерный smoke `/` и `/orders`
  (route stubs допустимы), логи/скриншоты без ПДн;
- evidence/report/handoff в папке задачи, абсолютные пути → `<worktree>`,
  prettier/diff-check, size ≤ 1200 additions.

**Не трогаю:** API, shared, `ru.ts`, миграции, `openspec/specs/`,
`tasks.md`, state/board/README/sprint/events, чужие task-папки,
зависимости; production-код — только при реальном RED-дефекте,
минимально; флаги/прод; D4-остаток (carrier browser confirm/foreign
404), A2b/D6/D7; не архивирую change 08; не коммичу, не пушу, не делаю
PR/merge.

**Стоп-условие:** нужно production-изменение шире минимального
RED-дефекта / новые зависимости / прод-доступ; браузер или стек не
поднимается и нельзя честно зафиксировать pass — записываю
blocker/residual, не выдумываю; тест не падает по ожидаемой причине,
ослабление существующих тестов, > 1200 additions; 3 неудачи; нужно
решение владельца/Architect — стоп → report/handoff, не гадаю.

## Что сделано

- C6 audit: [evidence/c6-audit.md](evidence/c6-audit.md) —
  требование → тест/evidence file:line, границы и residuals.
- Закрыт реальный RED-дефект: H2 «Состав» на `/orders/:id` и
  `/admin/orders/:id` переполнял бокс на 320@200% text zoom
  (`262.25 > 253`; 4 failed); добавлен минимальный `break-words` в
  `apps/web/src/pages/OrderPage.tsx:538` и
  `apps/web/src/pages/AdminOrderPage.tsx:129-132`; GREEN 60/60
  (`order-detail-typography.spec.ts`).
- Закрыт coverage gap: новый `apps/web/e2e/order-detail-a11y.spec.ts`
  (buyer `/orders/:id` manual shipped/delivered flags off + manual ack
  flags on; axe 320/1440 light/dark; `<ol>/<time>`; `aria-describedby`);
  добавлен в `apps/web/playwright.lifecycle.config.ts:29-33`.
- Свежие прогоны: `orders-states-typography.spec.ts` 40/40;
  `lifecycle-a11y.spec.ts` flags off 4 passed/8 skipped + flags on 8
  passed/24 scans; merged axe 28+12 scans = 40 scans, 0 violations,
  0 serious/critical.
- C7: orchestrator verify на head `5ca0d61` exit 0 (web 433, API 549,
  shared 219, i18n 4, openspec 12/12 strict;
  [evidence/orchestrator-verify.txt](evidence/orchestrator-verify.txt)),
  C-evidence [evidence/c7-evidence.md](evidence/c7-evidence.md),
  локальный preview smoke [evidence/c7-preview-smoke.md](evidence/c7-preview-smoke.md)
  (build exit 0, HTTP 200 `/` и `/orders`, browser smoke 320/1440 +
  `/orders/4242` 320@200%, **local preview, not prod/CI**).
- Проверки: [report.md](report.md) таблица; prettier/diff-check 0;
  size 572 additions ≤ 1200; абсолютные пути → `<worktree>`.

## Что осталось

- Ревью не-автора и PR/merge — оркестратор; изменения уже в head
  `5ca0d61` (commit оркестратора, worker не коммитил).
- Координатору: отметить C6/C7 в
  `openspec/changes/08-order-lifecycle/tasks.md` (не редактировал по
  owns).
- Residual/follow-up (не блокеры):
  - API/DB-зависимые спеки (`a11y.spec.ts`, `delivery-a11y.spec.ts`,
    `layout.spec.ts`, `orders-pagination*.spec.ts`,
    `lifecycle-flow.spec.ts`) не перезапускались — нужна граница/ссылка
    на D4, без выдуманного pass;
  - `order.error.title` «Заказ не загрузился» на 320 base и 768@200%
    оставляет «не» в конце строки — нужен NBSP в `ru.ts` (вне owns,
    follow-up Copywriter/i18n);
  - `/orders/:id` 320@200% page reflow (`scrollWidth 363 > 320`) от
    существующей строки итога (`OrderPage.tsx:554-558`) — PBI-10-класс
    exception, не H2;
  - buyer confirm flag (`VITE_BUYER_CONFIRM_DELIVERED_ENABLED`) off в
    lifecycle config/dev — CDEK two-step confirm покрыт unit и
    API-gated `a11y.spec.ts:243-341`, не новым stub axe;
  - `tasks.md`, D4-остаток (carrier confirm/foreign 404), A2b/D6/D7 —
    вне задачи.

## Грабли / проверки

- Vite dev :5173 для stub-спеков поднимать/убивать в одной команде
  (`trap`), иначе порт остаётся занят.
- Flags-on axe запускать только через
  `playwright.lifecycle.config.ts` (он поднимает :5174 files off и :5175
  files on); без API он работает для `lifecycle-a11y.spec.ts` и
  `order-detail-a11y.spec.ts`, т.к. ответы замоканы в браузере.
- `pnpm verify` требует `DATABASE_URL_TEST` на изолированную *_test БД;
  использовалась локальная `postgres://localhand@127.0.0.1:55482/localhand_c6_test`.
- `vite preview` остановлен `trap` (SIGTERM), поэтому
  `c7-preview-server.log` содержит `ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL`
  после старта; все HTTP/browser проверки завершились exit 0 при живом
  сервере.
- Preview smoke — локальный `127.0.0.1:4173`, не `localhand.store`, не
  CI/прод; скриншоты с ПДн не создавались/не коммитились.

## Открытые треды

- Нет блокеров. Вопросы по residual — координатору/reviewer:
  достаточно ли D4-границы для API-зависимых axe-спеков и нужен ли
  отдельный PBI на NBSP `order.error.title` + reflow строки итога.
