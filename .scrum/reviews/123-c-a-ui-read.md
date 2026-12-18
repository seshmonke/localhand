# Review: PR #123 — S5-c-a lifecycle UI read path (C-A, повторное ревью)

> **Context:** `status: approved` · `updated: 2026-11-30` ·
> `reviewer: scrum-reviewer (не автор)` · `sprint: 5` · `task: S5-c-a` ·
> `change: 08-order-lifecycle` · `tier: T1 UI read-only (change T2)` ·
> `base: main@1280123` · `head: task/S5-c-a-ui-read@9dc76f5` ·
> links: [PR #123](https://github.com/seshmonke/localhand/pull/123) ·
> [brief](../sprints/5/tasks/S5-c-a/brief.md) ·
> [report](../sprints/5/tasks/S5-c-a/report.md) ·
> [handoff](../sprints/5/tasks/S5-c-a/handoff.md) ·
> [copy review](../sprints/5/tasks/S5-c-a/copy-review.md) ·
> [evidence](../sprints/5/tasks/S5-c-a/evidence/) ·
> [spec](../../openspec/specs/order-lifecycle/spec.md) ·
> [DoD](../../docs/quality/dod.md)

## Вердикт

**APPROVE.** P0 — 0; **P1 — 0**; **P2 — 0**; P3 — 6.
Блокирующих нет. C-A read-only границы соблюдены: нет C-B UI-действий,
нет изменений `apps/api`, `openspec/specs/` и change 11; size **698**;
`pnpm verify` 0; e2e manual evidence — 1 passed. Код не правил, не
мержил, артефакт не коммитил.

## Закрыто с прошлого круга

| Пункт | Доказательство | Статус |
|---|---|---|
| P1 e2e «Ручной трек» | `apps/web/e2e/delivery-flow.spec.ts:271,303` теперь «Доставка продавцом»; `evidence/e2e-manual.txt` — 1 passed (3.3 s) | **closed** |
| P2 RED финальных тестов | `evidence/red-web-final.txt` — **20 failed / 280 passed** из 300, включая loading/401/404/hint/empty/labels/visibility; авторский прогон против pre-fix `apps/web/src` | **closed** |
| P2 loading test | `apps/web/src/pages/OrderPage.test.tsx:284-303` — отложенный events, «Загружаем историю заказа…», затем empty; GREEN 300 | **closed** |
| P3 board/state/PR | `.scrum/board.json:400-406` `pr: 123`; `.scrum/sprints/5/sprint.md:20` PR #123; `.scrum/state.json:10` PR #123 in review | **closed** |
| P3 report 409/H2/trace | `report.md:13,74`; `handoff.md:15,23,34` — 409 как refetch, H2 как section-style, trace за SM | **closed** |
| P3 copy-decisions | `docs/design/copy-decisions.md:3` updated 2026-11-30; `:119` rename `delivery.status.manual` | **closed** |
| P3 AdminOrders 429 | `AdminOrdersPage.test.tsx:220-241` — 429 hint + retry, «Нет платежа» после refetch | **closed** |
| P3 detail-payment 429 | Не закрыт кодом; `handoff.md:31` — P3 owner Frontend, срок C-B/D4 | **accepted debt** |

## Проверено

- **C1 RED:** авторский финальный RED 20/280; я независимо откатил
  `apps/web/src` к `1280123` при финальных тестах и `ru.ts` — на
  изменённых test-файлах **20 failed / 90 passed, exit 1**; источник
  восстановлен. RED-лог включает loading/401/404/hint/empty — прошлый
  пробел закрыт.
- **C2 labels/copy:** `order.status.shipped/delivered`,
  `order.lifecycle.*`, `delivery.status.sellerReported` (NBSP),
  `delivery.sellerManaged.hint`, `payment.read.rateLimited`; Copywriter
  review APPROVE; `Text:` в PR; `pnpm check:i18n` 0, baseline 0.
- **C3 buyer read:** badge shipped/delivered поверх payment, track,
  «Доставка продавцом» + hint, история `<ol>/<time>`, 401
  `SessionExpiredState`, 404 generic error + retry, 429 hint + retry,
  loading (новый тест), error, no actions — тесты есть.
- **C5 lists/cards:** shipped/delivered labels, paid-or-later fallback,
  pay only `new`, delivery card paid+, seller_reported, 429 hint + retry
  в buyer/seller списках. Detail-payment 429 — P3 debt.
- **C6 a11y:** axe buyer 320/1440 light/dark, lifecycle shipped/delivered
  (вкл. sellerReported-чип), `<ol>/<time>`, focus/contrast; новый H2 —
  section-style, не display; evidence `axe-a11y.txt`,
  `axe-lifecycle.txt`.
- **Scope:** нет C-B UI/actions, нет `apps/api`, `openspec/specs/`,
  change 11. E2E a11y использует ack/deliver API только как fixture —
  это не UI-действия, но `report.md:43` «C-B actions не тестировались»
  неточно (P3-4).
- **Size:** 698 additions code+tests (≤1200): 651 C-A + 47 closure.
- **Trace:** task S5-c-a → change 08 → PR #123 → этот review →
  evidence → status review; B7 `[x]`, C1/C2/C3/C5/C6 остаются `[ ]`
  (C-B/D открыты); README next gate корректен; change 08 active,
  archive не заявлен.

## P3 (не блокируют)

### P3-1. Detail-payment 429 не использует `payment.read.rateLimited`

**Файлы:** `apps/web/src/pages/OrderPage.tsx:574-584`,
`apps/web/src/pages/AdminOrderPage.tsx:257-264` — общий
`payment.read.error`; ключ используется только в `PaymentReadStatus`
(`apps/web/src/components/admin/payment-read.tsx:34`). Seller-список
теперь покрыт тестом, detail — нет. `handoff.md:31` фиксирует owner
Frontend и срок C-B/D4. **Действие:** оставить как принятый P3-долг;
реализовать вместе с C-B/D4.

### P3-2. PR body и C1-строка report устарели по счётчикам

**Файлы:** PR body — «RED 14 failed; web 298/298; size 651»;
`report.md:29` — «14 failed, 281 passed». Финальный head: RED 20/280,
web 300, size 698, e2e manual 1 passed. **Действие:** обновить PR body
и C1-строку (или явно разделить «исходный RED» и «финальный RED»).

### P3-3. Board/state `updated_at` не сдвинуты

**Файлы:** `.scrum/board.json:3` и `.scrum/state.json:7` — 17:50Z,
хотя содержимое обновлено позже (PR 123, trace). **Действие:** SM
обновляет timestamp при следующей правке; на merge — вместе с trace.

### P3-4. «C-B actions не тестировались» неточно

**Файлы:** `report.md:43`; `apps/web/e2e/a11y.spec.ts:229-245` вызывает
`POST /orders/:id/acknowledge` и `POST /seller/orders/:id/deliver` как
fixture для shipped/delivered. UI-действий C-B нет, поэтому граница
C-A соблюдена; формулировку стоит уточнить («API-fixture, не UI»).

### P3-5. Loading-тест не проверяет `aria-live`

**Файлы:** `OrderPage.test.tsx:284-303` проверяет текст
«Загружаем историю заказа…»; `OrderPage.tsx:303-307` содержит
`<output aria-live="polite">`. **Действие:** добавить assert
`aria-live="polite"` (или сослаться на axe-покрытие), не блокер.

### P3-6. «PO/brief decision» и evidence-заголовки

**Файлы:** `report.md:32` — «delivery card paid+ (PO/brief decision)»,
отдельного PO-артефакта нет; source — brief C5 с неоднозначной
формулировкой. `evidence/e2e-manual.txt` не содержит head/env/exit,
`evidence/verify.txt` — без явного exit code (report-таблица даёт 0).
**Действие:** записать явное решение PO/owner (или переформулировать
в brief), добавить head/exit в evidence. Не блокер: поведение
соответствует brief, размер/тесты сходятся.

## Drift-проверка

- **Старые имена:** статусных «Ручной трек» не осталось; e2e обновлён.
  Оставшиеся «Ручной трек» — action/label (`admin.delivery.manual.title`/
  `saved`), спека/runbook — не статус; корректно.
- **Будущее как текущее:** финальный RED/GREEN и e2e evidence
  согласованы; PR body/C1-строка — P3-2, не блокер.
- **Обещание теста без ссылки:** loading/401/404/hint/empty теперь в
  `red-web-final.txt` и GREEN; detail-429 — P3-1 с owner/сроком.
- **`No doc change`:** doc change есть (`copy-decisions.md`), дата и
  rename обновлены; хостовые доки не менялись.
- **Trace:** task → change → PR #123 → review → evidence → status
  review; B7 `[x]`, C-задачи открыты; README next gate «C UI read
  path review+merge → C-B → D → archive 08 → PR 11»; change active,
  archive не заявлен. Board/state timestamp — P3-3.
- **Статус change:** `08-order-lifecycle` active, `openspec validate
  --all --strict` 11/11 — ок.

## Команды и exit (head `9dc76f5`)

| Команда | Exit | Результат |
|---|---:|---|
| `pnpm verify` (dedicated `DATABASE_URL_TEST`) | 0 | web 300/300, API 442/442, shared 171, i18n 4, openspec 11/11, build OK |
| `pnpm check:i18n` | 0 | 670 keys, 665 production usages, baseline 0 |
| `pnpm check:public` | 0 | 1204 tracked files, secrets/PII не найдены |
| `pnpm typecheck` / `pnpm lint` / `pnpm format:check` | 0 | shared+i18n build, oxlint, prettier clean |
| `pnpm openspec:validate` | 0 | 11/11 strict |
| `pnpm --filter @localhand/web test` | 0 | 37 files / 300 tests |
| `git diff --check 1280123...HEAD` | 0 | clean |
| RED-репродукция: откат `apps/web/src` к `1280123`, финальные тесты | 1 | 20 failed / 90 passed на 6 изменённых test-файлах; source восстановлен |
| `gh pr checks 123` | — | `verify` pass 1m24s; `review-gate` fail (ожидаемо до approve) |

**E2E:** авторский `evidence/e2e-manual.txt` — `playwright test -g
"manual fallback"` 1 passed; статически оба ассерта обновлены на
«Доставка продавцом». Dev-stack e2e я не перезапускал (manual gate);
это единственное ограничение ревью. API-прогон — на отдельной
тестовой БД, не на dev-данных.

## Итог

Все три прошлых блокера закрыты: e2e-ярлык исправлен и прогнан,
финальный RED 20/280 покрывает loading/401/404/hint/empty, loading
test добавлен. Остались только P3-полировка/долги (detail-429 с
owner/сроком, счётчики PR body, timestamps, формулировки, aria-live
assert). **APPROVE.**
