# Review: PR #124 — S5-c-b1 buyer lifecycle actions behind flags (re-review 2)

> **Context:** `status: approved` · `updated: 2026-11-30` ·
> `reviewer: scrum-reviewer (не автор)` · `sprint: 5` · `task: S5-c-b1` ·
> `change: 08-order-lifecycle` · `tier: T1 UI (change T2)` ·
> `base: main@b18f47c` · `head: task/S5-c-b1-buyer-actions@0fd308c` ·
> links: [PR #124](https://github.com/seshmonke/localhand/pull/124) ·
> [brief](../sprints/5/tasks/S5-c-b1/brief.md) ·
> [report](../sprints/5/tasks/S5-c-b1/report.md) ·
> [handoff](../sprints/5/tasks/S5-c-b1/handoff.md) ·
> [copy review](../sprints/5/tasks/S5-c-b1/evidence/copy-review.md) ·
> [evidence](../sprints/5/tasks/S5-c-b1/evidence/) ·
> [spec](../../openspec/specs/order-lifecycle/spec.md) ·
> [DoD](../../docs/quality/dod.md)

## Вердикт

**APPROVE.** P0 — 0; **P1 — 0**; P2 — 1; P3 — 10.
Кодовых блокеров нет. P2-1 — поправить цель e2e-отсрочки
(`D3` → `D4`) в `e2e-deferred.txt`/report/handoff/PR body до merge;
это trace/DoD-документ, не код. После правки — merge разрешён
(повторный review не нужен). Код не правил, не мержил, артефакт не
коммитил.

## P1/P2 прошлого круга

| Пункт | Статус | Доказательство |
|---|---|---|
| P1: confirm/delivered badge заказа | **closed** | `OrderPage.test.tsx:280,530` — `findByText("Доставлен", { exact: true })` для `order.status` **и** отдельно `Доставлено` внутри region «Доставка»; оба теста 317/317 |
| P2-1: trace board/sprint/state | **closed** | `board.json:418-424` `pr: 124`, `status: review`; `sprint.md:20` C-A merged, `:21` C-B1 `#124 | review (flags off)`; `state.json:10` C-B1 P1 fixed/re-review; C-A merged |
| P2-3: optional return_policy | **closed** | `OrderPage.test.tsx:730-746`: submit enabled сразу после 3 обязательных, **до** optional; optional `not.toBeRequired()`; затем optional не ломает submit |
| P2-2: browser e2e confirm/ack | **closed с оговоркой** | `evidence/e2e-deferred.txt`: owner QA, reason size/fixtures, evidence jsdom+axe; **due указан D3, а browser e2e — D4** (см. P2-1 ниже) |
| P3: ack только paid/shipped | **closed** | `ManualDeliveryAck.tsx:41` `paid || shipped`; тесты `new`/`payment_pending` hidden, `paid` shown, shipped — существующий |
| P3: `key={order.id}` | **closed (код)** | `OrderPage.tsx:651-657` ключи на confirm и ack; отдельного rerender-теста нет — P3-4 |
| P3: `aria-required` | **closed** | `ManualDeliveryAck.tsx:116` на трёх обязательных; optional без; тест `toBeRequired`/`not.toBeRequired` |
| P3: copy-review 32 | **closed** | `copy-review.md:10` «32 значения»; `ru.ts` 32 значения совпадают 1:1 |
| P3: copy-decisions | **closed** | `docs/design/copy-decisions.md` — блок C-B1: флаги, 32 значения, paid/shipped gate, draft hash |
| P3: brief flags | **closed** | `brief.md` — owner decision 30.11.2026, оба флага default `false`, legal OPEN |
| Size / web | **closed** | 1051 additions code+tests, deletions 2; web 317/317 |

## P2 (1, не код)

### P2-1. E2E-отсрочка указывает на D3, но browser e2e — D4

**Файлы:** `.scrum/sprints/5/tasks/S5-c-b1/evidence/e2e-deferred.txt`
(`Due: D3`), `report.md` («browser e2e — QA, D3»), `handoff.md`
(«Browser e2e confirm/ack — QA, D3»), PR body («deferred to D3»).

**Факт:** в `openspec/changes/archive/2026-12-18-08-order-lifecycle/tasks.md`
**D3 — API/DB e2e**, а **D4 — Browser e2e** (seller ship, buyer confirm
после CDEK delivered, manual evidence/ack, 409/429, 404/401, axe).
Отсрочка browser confirm/ack на D3 не покрывает UI-сценарий; D4
остаётся открытым и должен быть целью.

**Действие:** `Due: D4` (owner QA), обновить report/handoff/PR body;
D4 уже содержит confirm/ack — отдельный новый task не нужен.
Owner: QA; срок: D4. Не блокирует код, но до merge trace должен
указывать на реальную задачу.

## P3 (10)

1. **PR body copy-секция устарела.** `Copy` всё ещё «15 values / web
   314/314», хотя `copy-review.md` — 32 значения, web 317/317. Обновить
   PR body (review-fixes уже говорит 32).
2. **Report/handoff `review head: dbcba11`.** Финальный head —
   `0fd308c`; обновить шапки report/handoff.
3. **`verify.txt` снят до merge.** 1226 tracked против 1229 на
   `0fd308c`; мой прогон `pnpm verify` на 0fd308c — 0. Перегенерировать
   evidence после merge или добавить пометку «pre-merge».
4. **`key={order.id}` без теста.** Код есть; нет rerender-теста смены
   заказа (checked/saved/confirming сбрасываются). Добавить 1 тест.
5. **Focus после cancel/error/success** не возвращается на trigger;
   success-live-region монтируется с контентом. Axe pass, но design
   требует focus/aria-live — P3.
6. **Тестовые пробелы evidence:** `http://` preview (тест только
   https+null), `handover_code` без preview, hint `waitingDelivered`,
   ack 401/404/409, confirm CDEK non-delivered. Код обрабатывает, но
   CI-регрессию не ловит.
7. **Confirm только `provider === "cdek"`** (`BuyerDeliveryActions.tsx:36-39`),
   design говорит «CDEK/fake»; если fake нужен для preview/e2e —
   расширить/зафиксировать.
8. **Условия продавца не показаны.** Ack просит «Я прочитал условия
   продавца…» (`ru.ts:197`), но на `/orders/:id` нет поверхности/ссылки;
   legal gate до включения. Legal OPEN, флаги off.
9. **Флаги UI-only.** `POST /orders/:id/deliver|acknowledge` уже в main
   и не проверяют VITE-флаг; это rollout UI, не authz/legal-граница.
10. **Preview/perf smoke и дельта бандла** не evidenced; C7/D7 `[ ]`.
    Bundle 728.07 kB (gzip 199.72) — без сравнения с base; preview
    smoke — owner gate.

## Drift-проверка

- **Старые имена:** P1 закрыт; `Доставлен` (order.status) и
  `Доставлено` (delivery.status) проверяются отдельно; старые buyer-
  строки отсутствуют.
- **Будущее как текущее:** state/board/sprint говорят «review (flags
  off)»; report/handoff head `dbcba11` и PR body copy 15/314 — P3-1/2.
- **Обещание теста без ссылки:** AC report ссылается на evidence;
  browser e2e отсрочен, но due D3 вместо D4 — P2-1; key без теста —
  P3-4.
- **`No doc change`:** `copy-decisions.md` обновлён, `Doc change` в
  report; PR body без явного `Doc change` — P3.
- **Trace:** task S5-c-b1 → change 08 → PR #124 → этот review →
  evidence → board `review`; C-A merged; C1/C2/C3/C5/C6 `[ ]`;
  research #125 merged (post-close entity council); change 08 active,
  archive не заявлен.
- **Spec/code:** нет `apps/api`, `openspec/specs/`, change 11, C-B2;
  флаги default false; evidence read видим; C3 не закрыт целиком.

## Команды и exit (head `0fd308c`)

| Команда | Exit | Результат |
|---|---:|---|
| `DATABASE_URL_TEST=... pnpm verify` (fresh `localhand_test`) | 0 | web 317, api 442, shared 171, i18n 4, openspec 11; check:public 1229 |
| `pnpm --filter @localhand/web test` | 0 | 38 files / 317 tests |
| `pnpm --filter @localhand/api test` | 0 | 50 files / 442 tests |
| `pnpm check:i18n` | 0 | 702 keys, baseline 0 |
| `pnpm openspec:validate` | 0 | 11/11 strict |
| `pnpm typecheck` / `lint` / `format:check` / `check:public` | 0 | clean; 1229 tracked |
| `git diff --check origin/main...HEAD` | 0 | clean |
| `git diff --numstat origin/main...HEAD -- apps packages` | — | **1051 additions, 2 deletions** |
| Playwright lifecycle, flags off | 0 | 1 passed (21.6 s) |
| Playwright lifecycle, flags on + `EXPECT_BUYER_ACK_UI=1` | 0 | 1 passed (22.1 s) |
| `gh pr checks 124` | — | `verify` pass 1m26s; `review-gate` fail (нет label `reviewed`) |
| Author RED evidence | — | 11 failed / 306 passed против pre-fix `src` |

**Оговорка:** API-тесты шли на отдельной `localhand_test`; перед
прогоном БД пересоздана (иначе возможны stale duplicate-phone/401).
Prod/dev данные не использовались.

## Итог

P1 badge и optional return_policy закрыты; ack paid/shipped, key,
aria-required, copy 32, copy-decisions, brief flags — закрыты; web 317,
size 1051, verify 0, axe off/on pass. Кодовых блокеров нет. Осталась
одна trace-правка: e2e-отсрочка должна указывать D4 (browser e2e), а
не D3 (API/DB). **APPROVE**; P2-1 поправить до merge, повторный
review не нужен.
