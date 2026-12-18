# Review: PR #116 — S5-1a-A1 08 lifecycle foundation

> **Context:** `status: approved` · `updated: 2026-11-30` ·
> `owner: scrum-reviewer (не автор)` · `sprint: 5` · `task: S5-1a-A1` ·
> `final review: 2026-11-30, head 95298284` ·
> `change: 08-order-lifecycle` · `tier: T2` ·
> `base: main@b82fa99` · `head: task/S5-1a-a1-core@95298284` ·
> links: [PR #116](https://github.com/seshmonke/localhand/pull/116) ·
> [change tasks](../../openspec/changes/archive/2026-12-18-08-order-lifecycle/tasks.md) ·
> [change design](../../openspec/changes/archive/2026-12-18-08-order-lifecycle/design.md) ·
> [DoD](../../docs/quality/dod.md) ·
> [openspec reference](../../.opencode/skills/scrum-crew/references/openspec.md) ·
> [git-quality](../../.opencode/skills/scrum-crew/references/git-quality.md) ·
> task-папка `S5-1a-a` в PR; A1-логи `a1-*`; старые файлы — P3.

## Вердикт (final @95298284)

**APPROVE.** P0 — 0; P1 — 0; P2 — 0; P3 — 4.
P2-1…P2-3 закрыты; P1 size закрыт owner-approved исключением
30.11.2026 (1121 code+tests); новых блокеров нет. P3 — evidence
hygiene/stacked-зависимости, не merge-гейт.

## Финальные проверки

| Команда / проверка | Exit | Результат |
|---|---:|---|
| `gh pr checks 116` @ `95298284` | — | `verify` **pass** 1m33s; `review-gate` fail — нет label `reviewed` (снимается после APPROVE) |
| локально `pnpm verify` @ `8e09842` (код A1; после — только docs/evidence) | **0** | API **44/398**; web **37/287**; shared **12/170**; i18n **4/4**; **0 skipped**; check:public **1142/0**; check:i18n **657/0/35**; OpenSpec **11/11** |
| `vitest run order-lifecycle.migration.db.test.ts orders.route.db.test.ts` | **0** | **16/16** |
| `pnpm openspec validate 08-order-lifecycle --strict` | **0** | valid |
| `node scripts/check-i18n.mjs` | **0** | baseline 0; 657 keys / 652 usages |
| `pnpm --filter @localhand/api db:generate` | **0** | `No schema changes` |
| `git diff --check b82fa99..95298284` | **0** | чисто (evidence whitespace убран) |
| size `b82fa99..95298284` | — | **1121** code+tests (1100 add / 21 del); exception принят |
| contract/DB probes | — | receipt без storageKey `false`; track со storageKey `false`; prod `http://localhost` `false`; dev localhost `true`; `paid→delivered` event `false` |
| `ru.ts` diff | — | пусто: новых production-строк нет |

## Size exception — принят

`S5-1a-a/size-exception.md` + `evidence/size-a1.txt`: owner decision
30.11.2026, size **1121** (1100/21), reason — единый foundation
(schema+contracts+PG18/constraint tests; split даст drift), deadline —
**Sprint 5 close**, artifact — файл + PR #116, dependency — A2v2 #117.
Метод исключает `.scrum/`, `docs/`, generated `apps/api/drizzle/meta/`;
совпадает с AGENTS. PR body содержит size-строку и ссылку. P1 закрыт.

## P1 — 0

## P2 — закрыты (re-review)

- **P2-1 evidence/trace** — task-папка `S5-1a-a` теперь в PR, A1-логи
  `a1-verify-final`/`a1-readpath-migration`/`security-p2-*`, API 398
  совпадает. Остались stale-файлы/ссылки — P3.
- **P2-2 text/TDD** — `Text:` в PR body; production-строки
  `shipped/delivered/seller_reported` убраны, `ru.ts` net-zero; web
  compile fallback с characterization-тестами; read-path test —
  characterization (P3).
- **P2-3 rollback/threat** — `rollback-note.md`; threat-model 08
  обновлён (A1 implemented, API/UI pending, D5 owner QA).
- P3 cross-field event / full error codes / migration evidence-ack
  constraints — добавлены и зелёные.

## P3 — follow-up (не блокируют)

1. **Evidence hygiene.** `red-db.txt` всё ещё содержит A2 audit-тесты
   (`order-lifecycle.audit.db.test.ts`) в A1 RED; старые `green-contracts`
   (59/59) и `green-web` (63) — исторические, не текущие 170/287.
   Пометить A2-часть как history или убрать, чтобы A1-evidence не
   смешивался с A2.
2. **Read-path test — characterization, не RED.** `a1-readpath-migration.txt`
   — green 16/16; contract-RED на `shippedAt`/`deliveredAt` есть, поэтому
   принимаю как regression; при per-endpoint RED — добавить лог/D.
3. **Compile fallback UX.** `shipped/delivered` → «Оплачен»,
   `seller_reported` → «Ручной трек» до C2. B не должен выставить статусы
   в UI раньше C2; зависимость/owner C2.
4. **Stacked/A2:** `payments.service.ts:88,212,526` и
   `shipment.service.ts:278,333,487` всё ещё `status === "paid"`; A2v2
   #117 должен merge до B; `order_manual_evidence.delivery_id` не связан
   composite-FK с `order_id` — B проверяет scope.

## Проверки первого review @7e0741e (история)

| Команда / проверка | Exit | Результат |
|---|---:|---|
| `pnpm install --frozen-lockfile` | **0** | lockfile up to date |
| `DATABASE_URL_TEST=<test-db> pnpm verify` | **0** | typecheck/lint/format/check:public 1115/0/check:i18n 0/test/build/openspec 11/11; API **44 files / 397**; web **37 / 285**; shared **12 / 169**; i18n **1 / 4** |
| `pnpm --filter @localhand/api exec vitest run src/orders/order-lifecycle.migration.db.test.ts` | **0** | **1/1**, PG 18.7, existing `paid` order |
| `pnpm --filter @localhand/shared test` | **0** | **169/169** |
| `pnpm openspec validate 08-order-lifecycle --strict` | **0** | Change is valid |
| `node scripts/check-i18n.mjs` | **0** | 660 keys, **baseline 0**, 35 allowlisted |
| `pnpm --filter @localhand/api db:generate` | **0** | `No schema changes, nothing to migrate` |
| `git diff --check b82fa99..HEAD` | **0** | чисто |
| `git diff --numstat b82fa99..HEAD` | — | всего 2888/16; **827** code+tests без generated `0007_snapshot.json`/journal (<1000) |
| `gh pr checks 116` | — | `verify` pass; `review-gate` fail — нет label `reviewed`, ожидаемо |
| contract probes (node) | — | `receipt` без `storageKey` — true; `http://` uploadUrl — true; `paid→delivered` event — true; `shipped` с `shippedAt:null` — true (P3) |

## P2 первого review @7e0741e (закрыты в re-review)

### P2-1 — Evidence/trace не соответствуют A1; task-папка вне PR

**Факт.** PR body: «`pnpm verify` 0 (api **416**, web 285, shared 169)».
На head `7e0741e` независимо: API **397** (44 files), web 285, shared 169.
416 — это A2 `88a15d2` (state/files/env/audit добавляют тесты); на
foundation-отчёте `report.md:9-16,26-34` AC-таблица смешивает A1–A6,
`handoff.md:15` говорит «PR не открыт». Task-папка
`.scrum/sprints/5/tasks/S5-1a-a/` существует только на
`task/S5-1a-foundation@3db6963` (после A2), не в A1; PR body называет
«A2 branch» без commit/ссылки. В A1 нет A1-специфичного verify/RED в
дереве; RED есть (`red-contracts.txt`, `red-db.txt`), но только во
внешней папке.

**Почему блокер.** Merge train требует evidence в task-папке и trace
task → change → PR → review → evidence → status. Сейчас проверяемость
PR #116 с GitHub неполная; цифра 416 — от другого дерева.

**Действие.** Приложить к PR ссылку на точный commit evidence
(`3db6963`) и A1-специфичные RED/GREEN/verify-логи (или copy A1-evidence
в A1); исправить `api 416 → 397` и branch name. Обновить `handoff.md`
(«PR #116 открыт»), `report.md` разделить A1/A2. **Task-папку не
обязательно дублировать в A1**: принимаю её на `task/S5-1a-foundation`
как durable-локацию при условии ссылки; если политика требует evidence
в PR — добавить только A1-логи. Board/sprint (`sprint.md:19`, #112)
обновляет SM после merge, не автор.

### P2-2 — Нет RED для web-label/read-path; text gate не закрыт

**Факт.** A1 меняет production UI/read-path:
`apps/web/src/components/orders/order-status.ts:20-21`,
`DeliverySummaryCard.tsx:16`, `packages/i18n/src/resources/ru.ts:168-169,250`,
`apps/api/src/orders/orders.service.ts:32-34,44-46,184-186,391-392`.
RED-evidence покрывает shared-контракты и DB-migration
(`red-contracts.txt`, `red-db.txt`); для web-label и API read-path
RED нет — только `green-web.txt`. Отчёт сам говорит:
«копирайт новых label — Copywriter review в C2» (`report.md:96-98`),
PR body — «No API routes/UI» и без `Text:`. Это T2-гейт
«тест падал без кода» + text gate; «компиляционный ripple» не отменяет
production-строки.

**Действие.** Добавить RED-логи на label/read-path (тест падает до
кода) и Copywriter review не-автора + `slop-check`/`motif-check` +
`Text: <ссылка>`; либо убрать production-строки из A1 и отдать их C2,
оставив в A1 только нейтральный compile-only mapping. Обновить scope
PR body: UI-файлы есть.

### P2-3 — Rollback/runbook и threat model разошлись

**Факт.** PR body: «migration down/forward note in runbook (A2)». В A2
`88a15d2` и foundation runbook `docs/stack/runbooks/order-lifecycle-rollback.md`
**нет**; design говорит D6 (`design.md:305-307,466`), task A7. При этом
`docs/quality/threat-model.md:224,275` после A1 всё ещё утверждает
«Код не написан» / «Проверки (план; код не написан)»; отчёт откладывает
это на D5 (`report.md:93-94`). Это drift «будущее как текущее» и
ложная rollback-ссылка.

**Действие.** Добавить в PR/task-папку короткий rollback note: schema
аддитивная, revert кода, enum-значения не удаляются, полный down/runbook
— A7/D6; исправить PR body. Обновить threat model (статус/ссылки на
migration/contract-тесты) или явно зафиксировать D5 owner/срок, чтобы
документ не врал. Runbook — до merge не обязателен, но ссылка на него
не должна быть ложной.

## P3 первого review @7e0741e (история)

1. `packages/shared/src/contracts/order.ts:95-100` — `ManualEvidence`
   принимает `receipt/photo` без `storageKey`, хотя DB-check
   `order_manual_evidence_storage_key_check` (`schema.ts:434-438`)
   отвергает; B может получить 500 вместо 400 `manual_evidence_invalid`.
   Добавить `superRefine` или явный тест/валидацию B.
2. `order.ts:166-174` — `ManualEvidenceUploadResponse` принимает
   `http://`; в тесте заявлен https. Ограничить https или исправить
   name/test.
3. `order.ts:69-74,215-225` — `OrderStatusEventSchema` принимает
   `paid→delivered`, `OrderSummarySchema` — `shipped` с `shippedAt:null`;
   DB это запрещает. Для response-DTO допустимо, но добавьте refine/
   тест или комментарий «DB-only invariant».
4. `order.test.ts:326-337` — тест errors проверяет 5 из 17 кодов; полный
   `ORDER_LIFECYCLE_ERROR_CODES` не зафиксирован. Добавить exact-list.
5. `order-lifecycle.migration.db.test.ts:141-201` — проверены columns/
   events/timestamps, но не constraint'ы evidence/ack, не
   `order_deliveries_seller_reported_provider_check`, не валидный
   `delivered`, не legacy `new/payment_pending`. Добавить по одному
   negative/positive на check.
6. Stacked-зависимость: `apps/api/src/payments/payments.service.ts:88,212,526`
   всё ещё `status === "paid"`; A2 меняет на `isPaidOrderStatus`. Не
   деплоить A1 отдельно дольше, чем до merge A2/B; иначе платёж на
   `shipped/delivered` не отсечётся.
7. `apps/api/src/delivery/shipment.service.ts:278,333,487` — после
   расширения `orderStatus` до `OrderStatus` при `shipped/delivered`
   возвращается `delivery_not_paid`; B должен дать корректный код/idempotent.
   `apps/web/src/pages/OrderPage.tsx:146` — shipped/delivered с
   `payment=null` показывает «оплата не начата»; C5.
8. Trace/status: `openspec/changes/archive/2026-12-18-08-order-lifecycle/tasks.md:30-55`
   A1–A3 не отмечены; `sprint.md:19`/`board.json` — PR #112, не #116;
   `docs/stack/adr/0003-orders.md:85` — старые `confirmed/cancelled`.
   Обновить после merge/в D5; ADR — P3 Architect.

## Drift первого review @7e0741e (история)

- **Старые имена:** ADR 0003 `confirmed/cancelled` (pre-existing, P3);
  в коде старых статусов нет.
- **Будущее как текущее:** threat-model `:224,275` «код не написан» —
  после A1 неверно (P2-3).
- **Обещание теста без ссылки:** threat-model `:275-306` перечисляет
  `order-lifecycle.db.test.ts`/`logs.test.ts`, которых нет; в A1 есть
  только migration test (P2-3).
- **`No doc change`:** есть в `report.md:19,91`, но не в PR body;
  `Text:`/copy review отсутствует (P2-2).
- **Trace:** task S5-1a-A1 → change 08 (active) → PR #116 → этот review
  → evidence на `task/S5-1a-foundation@3db6963` (не в A1, не linked) →
  status `#112/review`, tasks unchecked (P2-1).
- **Task-папка:** принимаю на foundation-ветке как durable-локацию, но
  требую точную ссылку из PR; дублировать всю папку в A1 не нужно.

## Security / PII / authz / a11y / perf первого review (история)

- `check:public` 0; секретов/PII в diff нет; тестовые данные вымышленные.
- `OrderStatusEvent` DTO не отдаёт `actorUserId`; evidence DTO по
  design — без storage_key/hash/actor; retention/sha256/content-type
  поля есть; legal/retention OPEN у owner.
- Authz новых ручек нет — A1 без API; FK `actor/user` restrict,
  order/delivery cascade. DB не связывает `order_manual_evidence.order_id`
  с `delivery_id.order_id` — B обязан проверять scope (P3, D2).
- A11y: новых контролов нет; только label-строки; axe/e2e для A1 не
  применимы. C5 — состояния/fallback.
- Perf: новых зависимостей/больших модулей нет; bundle delta не меняет
  бюджет; preview/cwv — C/D.

## Итог первого review @7e0741e (история)

**REQUEST_CHANGES.** Ядро A1 (schema/0007, shared-контракты, PG18-тест,
read timestamps) корректно; `pnpm verify` 0, `openspec validate 08
--strict` 0, i18n baseline 0, size 827. Блокируют 3 P2: evidence/trace
A1 vs A2, отсутствие RED + text gate для web/read-path, ложный
runbook/threat-model drift. P3 — контрактные инварианты и stacked-
зависимости A2/B/C. Merge — не автору; после закрытия P2 — повторный
`verify` и review.
