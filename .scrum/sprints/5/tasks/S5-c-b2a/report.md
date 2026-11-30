# Report: S5-c-b2a — seller ship action

> **Context:** `status: done` · `updated: 2026-11-30` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-c-b2a` · `change: 08-order-lifecycle` ·
> `tier: T1` · `branch: task/S5-c-b2a-seller-ship` · `base: e5c0816` ·
> links: [brief](brief.md) · [spec](../../../../openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md) ·
> [design](../../../../openspec/changes/08-order-lifecycle/design.md) ·
> [handoff](handoff.md)

## Итог

C-B2a seller ship реализован: продавец отмечает оплаченный заказ
отправленным, manual — с треком, CDEK — только без body после handoff.
После `shipped` доставка read-only, показывается `seller_reported` и
история заказа. Manual deliver/evidence upload/ack — C-B2b, не в PR.

- Size additions: **641** code+tests (≤1200), deletions 7.
- Tests: web **339/339**; api 442; shared 171; i18n 4; openspec 11.
- `pnpm verify` — 0; i18n baseline 0; axe lifecycle — pass.
- Copy keys — `copy_reviewed`: Copywriter REQUEST_CHANGES закрыт, legal parts нет.
- API/spec/11 не менялись; trace board/state/sprint — внешний SM-коммит
  `bd314a1`/`e8840eb`, не код C-B2a.

## Review #126

- P1-1: blocked ship-кнопка больше не native `disabled`; остались
  `aria-disabled` и guard в `onClick`; keyboard-тест проверяет focus,
  доступное описание и то, что Enter не отправляет POST.
- P1-2: negative polling-тест
  `it.each(["quoted","delivered","manual","canceled","failed"])`
  восстановлен.
- P2: manual без сохранённого трека показывает disabled-действие + hint
  (не скрывается); CDEK `delivered` активен; `order_not_paid` 409 в
  матрице ошибок; «Доставка доступна после оплаты.» не показывается на
  shipped/delivered.
- P3: trace board/sprint — PR #126 проверен; i18n 716 keys; tracked 1242;
  replay/UI ссылки ниже; preview не запускался.

## Replay и UI

- API replay: [order-lifecycle.route.db.test.ts](../../../../apps/api/src/orders/order-lifecycle.route.db.test.ts)
  — `ships a manual order in one transaction, binds the track and replays
  as a no-op`.
- UI status: [AdminOrdersPage.test.tsx](../../../../apps/web/src/pages/AdminOrdersPage.test.tsx)
  — `ships a paid manual order and shows the read-only shipped state`.

## AC

| AC | Результат | Evidence |
|---|---|---|
| C1 RED: seller-тесты падают на ship action, track, disabled hint, read-only, 409/429 | pass: 18 failed / 321 passed против pre-fix `src` | `evidence/red-web.txt` |
| Ship-блок: manual (с треком или disabled без трека) вне canceled/failed; CDEK created/in_transit/delivered; quoted/canceled/failed скрыты; CDEK delivered active; 409 `delivery_not_in_transit` и `order_not_paid` в UI | pass | `evidence/green-web.txt` |
| Ship: `POST /seller/orders/:id/ship`; manual `{trackNumber}`, CDEK без body; `seller_reported`; replay 200; 400/409/429 | pass (API B1 + UI) | `evidence/green-web.txt` |
| UI `/admin/orders/:id`: «Отметить отправленным», поле трека, `aria-disabled` + `aria-describedby` без трека; после shipped — read-only, статус/история | pass | `evidence/green-web.txt` |
| C6 a11y: labels, focus, disabled, live-region, axe 320/1440 light/dark | pass: admin paid + shipped | `evidence/axe-lifecycle.txt` |
| C2 copy keys — `copy_reviewed`; `Text:` в PR; без legal claims | pass | `evidence/copy-review.md` |
| Не делать manual deliver/evidence/ack (C-B2b), не менять API/spec/11/state/board; `pnpm verify` 0; i18n 0; size ≤1200 | pass | `evidence/verify.txt`, `evidence/i18n.txt`, `evidence/size.txt` |

## RED → GREEN

- RED: финальные web-тесты против pre-fix `apps/web/src` (только
  `AdminDeliveryCard.tsx`, `lib/api.ts`, `lib/queries.ts` откатаны к
  `e5c0816`; тесты оставлены) — **18 failed, 321 passed**: ship manual,
  disabled без трека, CDEK created/in_transit, read-only+history,
  page integration, 401/404/400/409/429 — `evidence/red-web.txt`.
- GREEN после восстановления `src` — **339/339** web,
  `evidence/green-web.txt`.

## Что сделано

- `AdminDeliveryCard.tsx`:
  - секция «Отправка» для `paid`: manual с треком и без трека (disabled +
    hint), статус не canceled/failed; CDEK `created`/`in_transit`/
    `delivered`; `quoted`, canceled, failed скрыты. Blocked button не
    имеет native `disabled`: `aria-disabled` + guard в onClick, доступна
    с клавиатуры; `aria-describedby` читает hint. Manual body
    `{trackNumber}`, CDEK — без body.
  - `POST /seller/orders/:id/ship`; success обновляет order cache и
    delivery cache, инвалидирует orders/events/delivery; replay не
    создаёт второй UI-переход.
  - 400 `track_mismatch`, 409 `shipment_required`/`order_not_paid`/
    `delivery_not_in_transit`, 401 session, 404 not-found, 429 rate-limit;
    409/429 refetch order/events/delivery.
  - после `shipped` — read-only delivery, `seller_reported`, история
    заказа через `GET /seller/orders/:id/events`, `<ol>/<time>`.
- `apps/web/src/lib/api.ts` — `shipSellerOrder`, `fetchSellerOrderEvents`.
- `apps/web/src/lib/queries.ts` — `useSellerOrderEventsQuery`,
  `sellerKeys.events`.
- `packages/i18n/src/resources/ru.ts` — 14 ключей `admin.ship.*` в блоке
  `copy_reviewed`.
- `apps/web/e2e/a11y.spec.ts` — admin paid/shipped scans 320/1440
  light/dark.

## Copy и legal

- Copywriter REQUEST_CHANGES C-B2a закрыт: `evidence/copy-draft.txt`,
  статус `copy_reviewed`; legal parts нет.
- Тексты P1/P2/P3 применены: CDEK handoff/409, track mismatch,
  shipment_required, без трека, not paid, error; success notice вынесен
  за `showShip`, live-region виден после shipped.
- `Text: .scrum/sprints/5/tasks/S5-c-b2a/evidence/copy-review.md`.
- `slop-check`: OK; `motif-check`: MOTIF нет, REPEAT доменных слов в плоском draft — false positive в `evidence/motif.txt`.
- Юридических claim нет; ship UI не обещает доставку/возврат.

## a11y (C6)

- Поле трека — label/hint, кнопка disabled + `aria-disabled` +
  `aria-describedby`, live-region для результата/ошибки, focus остаётся
  в форме.
- Axe lifecycle: admin paid (ship UI) и admin shipped (read-only +
  history), 320/1440, light/dark — 0 serious/critical,
  `evidence/axe-lifecycle.txt`.

## Проверки

| Команда | Exit | Результат |
|---|---|---|
| `pnpm --filter @localhand/web test` | 0 | 339/339, 38 files |
| `pnpm check:i18n` | 0 | baseline 0, 0 Cyrillic finds |
| `playwright test -g "lifecycle"` (`LIFECYCLE_A11Y=1`) | 0 | 1 passed |
| `pnpm verify` (`DATABASE_URL_TEST`) | 0 | web 339, api 442, shared 171, openspec 11 |
| `git diff --check main...HEAD` | 0 | clean |
| tracked files (`check:public`) | 0 | 1242 (final tree) |
| preview | — | не запускался |

## Риски и границы

- Manual track в ship-поле должен совпадать с сохранённым; mismatch — 400
  `track_mismatch`, delivery не меняется.
- CDEK ship недоступен до `in_transit`/`delivered`; `created` — 409.
- Browser e2e ship — C-B2b/D4, не в этом PR; preview не запускался,
  evidence jsdom + axe.
- Seller deliver/evidence upload/ack — C-B2b, вне PR.
- API/spec/11 не менялись; trace board/state/sprint — внешний SM-коммит
  `bd314a1`/`e8840eb`, не код C-B2a.

## Files

- `apps/web/src/components/admin/AdminDeliveryCard.tsx`
- `apps/web/src/pages/AdminOrdersPage.test.tsx`
- `apps/web/src/components/admin/AdminDeliveryCard.test.tsx`
- `apps/web/src/lib/api.ts`, `apps/web/src/lib/queries.ts`
- `apps/web/e2e/a11y.spec.ts`
- `packages/i18n/src/resources/ru.ts`
- `.scrum/sprints/5/tasks/S5-c-b2a/*`
