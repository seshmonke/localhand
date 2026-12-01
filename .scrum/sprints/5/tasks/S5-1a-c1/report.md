# Report: S5-1a C1 — seller CDEK deliver UI (test-first)

> **Context:** `status: merged` · `updated: 2026-12-01` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-1a-c1` · `change: 08-order-lifecycle` ·
> `tier: T2-путь, UI only` · `branch: task/S5-1a-c1-cdek-ui` ·
> `base: 91a8424` · `head: 286a066` ·
> links: [brief](brief.md) · [handoff](handoff.md) · [evidence](evidence/) ·
> [spec](../../../../../openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md)

## Итог для координатора (≤ 10 строк)

- Статус: **done** — код/тесты/axe и не-авторский Copywriter review готовы
  ([APPROVE](.scrum/reviews/133-c1-copy.md)); P3-формулировки — follow-up C2.
- Сделано: seller CDEK deliver UI на `/admin/orders/:id` за флагом;
  POST без тела; success refetch order/events/delivery; 409/429 по коду.
- Коммиты: `ee7ca6a` RED → `8c968f1` GREEN → `fb25b75` key по orderId.
- Evidence: [evidence/](evidence/) — RED/GREEN, web 346/346, axe on/off,
  size 399, copy pre-check (slop/motif OK), verify.
- Copy: [APPROVE](.scrum/reviews/133-c1-copy.md), P1/P2 нет; P3-формулировки
  перенесены в C2; legal OPEN, строки draft.
- Debts: 401 `deliverError`/sessionExpired и keyboard-тесты — C2;
  permanent browser e2e/axe — D4 (owner QA, close 08); флаг off до legal+D4.
- Doc change: `No doc change: host docs unchanged; task artifacts in .scrum.`
- PR [#133](https://github.com/seshmonke/localhand/pull/133) merged `286a066`.

## AC и evidence

| AC | Проверка | Результат | Ссылка |
|---|---|---|---|
| Флаг default `false`; действие/запросы отсутствуют; ship C-B2a не менялся | component test flag off; full web tests | pass | `evidence/green-targeted.txt`, `evidence/green-web.txt` |
| CDEK `created`/`in_transit`: disabled + hint, без запроса | jsdom: `aria-disabled`, `aria-describedby`, click не шлёт POST; `created`/Enter/Space — C2 gap | partial | `evidence/green-targeted.txt` |
| CDEK `delivered` + `shipped`: кнопка, POST без тела, success → refetch order/events/delivery, read-only | component + page: `postBody === undefined`, GET order/events/delivery > 1, badge «Доставлен» | pass | `evidence/green-targeted.txt` |
| 409/429: сообщение по коду, refetch, состояние не теряется, повтор по правилам сервера | `delivery_not_delivered` и `rate_limited`: error text, GET refetch, snapshot, button state | pass | `evidence/green-targeted.txt` |
| a11y: labels/hint `aria-describedby`, focus после успеха, pending/disabled; axe 320/1440 light/dark off/on | jsdom focus/aria + ad-hoc axe: on 8 scans / off 4 scans, 0 violations | pass | `evidence/green-targeted.txt`, `evidence/axe-summary.txt` |
| Copy: draft в `ru.ts`, Copywriter review не-автора, slop/motif, legal OPEN | APPROVE, P1/P2 нет; P3 в C2 | pass | `.scrum/reviews/133-c1-copy.md`, `evidence/slop.txt`, `evidence/motif.txt` |

## TDD / ATDD

- RED (`ee7ca6a`): `pnpm --filter @localhand/web exec vitest run
  src/components/admin/AdminDeliveryCard.test.tsx
  src/pages/AdminOrdersPage.test.tsx` → **6 failed / 86 passed**;
  падения по ожидаемой причине: нет региона «Завершение доставки»
  (waiting, ready/success, pending, 409, 429, page success).
  Flag-off тест зелёный до реализации — это regression-тест отсутствия.
  Лог: `evidence/red-targeted.txt`; сводка: `evidence/red-summary.txt`.
- GREEN (`8c968f1`): та же команда → **92/92**;
  web typecheck/test → **346/346**; `check:i18n` → 0 findings.
  Логи: `evidence/green-targeted.txt`, `evidence/green-web.txt`.
- REFACTOR (`fb25b75`): `key={order.id}` для карточки — состояние deliver
  не переезжает между заказами; та же команда 92/92.
- ATDD happy/error: Given shipped+CDEK delivered → When click → Then
  POST без тела, refetch, read-only; Given in_transit → Then disabled/hint;
  Given 409/429 → Then message/refetch/state.

## Изменения

- `apps/web/src/lib/features.ts` — `isSellerDeliverActionsEnabled()`,
  default `false`.
- `apps/web/src/lib/api.ts` — `deliverSellerOrder(orderId)`, POST без тела.
- `apps/web/src/components/admin/AdminDeliveryCard.tsx` — секция
  «Завершение доставки» за флагом; aria-disabled/aria-describedby;
  mutation; success refetch order/events/delivery; focus на notice.
- `apps/web/src/pages/AdminOrderPage.tsx` — `key={order.id}`.
- `packages/i18n/src/resources/ru.ts` — 9 draft-ключей `admin.deliver.*`
  (`copy_pending`, legal OPEN).
- `apps/web/.env.example` — новый флаг `false`.
- Тесты: `AdminDeliveryCard.test.tsx`, `AdminOrdersPage.test.tsx`.
- Контракты/схема/миграции/зависимости: **нет**; server/shared/OpenSpec
  behavior не менялись.

## Проверки

| Команда | Exit | Вывод (хвост) |
|---|---:|---|
| targeted vitest | 0 | 92/92 |
| `pnpm --filter @localhand/web typecheck` | 0 | tsc web + e2e |
| `pnpm --filter @localhand/web test` | 0 | 346/346 |
| `pnpm check:i18n` | 0 | 0 missing/dead, baseline 0 |
| ad-hoc axe on/off | 0 | on 8 scans, off 4 scans, 0 violations |
| `pnpm verify` | see `evidence/verify.txt` | полный лог |
| `git diff --numstat 91a8424` | — | **399 additions**, 7 deletions |
| `git diff --check` | 0 | clean (перед verify) |

## Doc change и drift

- Host-файл: `No doc change: host docs unchanged; task artifacts in .scrum.`
- Stale claims: none; строки `copy_pending`, legal OPEN не выданы за финал.
- Обещание теста: RED/GREEN ссылки и evidence выше.
- Старые имена/будущее как текущее: none; manual evidence/ack/buyer UI
  не добавлялись и не обещаются этим срезом.

## Handoff

- Что осталось: non-author Copywriter review (request готов); при
  изменениях — применить значения, обновить тесты 1:1 и перезапустить
  targeted + web tests. Browser e2e реального deliver-перехода — D4/QA;
  в этом срезе только ad-hoc axe, постоянный e2e не добавлялся из-за
  лимита 399/400.
- Грабли: локальный fake delivery отдаёт `provider: "fake"`; UI, как и
  ship C-B2a, показывает carrier-действия только для `provider: "cdek"`,
  поэтому ad-hoc axe патчил provider UI-only. Сервер fake-провайдера
  трактует как carrier.
- Открытые треды: `#task-S5-1a-c1` (copy review), `#spec` не требуется.
- Следующий шаг: Copywriter review → merge train (ревью не-автора) → D4.

## Блокеры

- Copywriter non-author review: платформенный лимит вложенных субагентов
  (`Subagent depth limit reached (1)`). Оркестратору нужно запустить
  Copywriter/`scrum-reviewer` на `evidence/copy-review-request.md`.
- Legal OPEN: пользовательские строки нельзя считать финальными.

## Read-back получателя (если передаётся)

«Понял: … Делаю: … Не трогаю: …»
