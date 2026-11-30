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

- Size additions: **543** code+tests (≤1200), deletions 27.
- Tests: web **322/322**; api 442; shared 171; i18n 4; openspec 11.
- `pnpm verify` — 0; i18n baseline 0; axe lifecycle — pass.
- Copy keys — `copy_pending`, Copywriter review later.
- API/spec/11/state/board не менялись.

## AC

| AC | Результат | Evidence |
|---|---|---|
| C1 RED: seller-тесты падают на ship action, track, disabled hint, read-only, 409/429 | pass: 11 failed / 311 passed против pre-fix `src` | `evidence/red-web.txt` |
| Ship: `POST /seller/orders/:id/ship`; manual `{trackNumber}`, CDEK без body; `seller_reported`; replay 200; 400/409/429 | pass (API B1 + UI) | `evidence/green-web.txt` |
| UI `/admin/orders/:id`: «Отметить отправленным», поле трека, `aria-disabled` + `aria-describedby` без трека; после shipped — read-only, статус/история | pass | `evidence/green-web.txt` |
| C6 a11y: labels, focus, disabled, live-region, axe 320/1440 light/dark | pass: admin paid + shipped | `evidence/axe-lifecycle.txt` |
| C2 copy keys — draft `copy_pending`; `Text:` в PR; без legal claims | pass (draft) | `evidence/copy-draft.txt` |
| Не делать manual deliver/evidence/ack (C-B2b), не менять API/spec/11/state/board; `pnpm verify` 0; i18n 0; size ≤1200 | pass | `evidence/verify.txt`, `evidence/i18n.txt`, `evidence/size.txt` |

## RED → GREEN

- RED: финальные web-тесты против pre-fix `apps/web/src` (только
  `AdminDeliveryCard.tsx`, `lib/api.ts`, `lib/queries.ts` откатаны к
  `e5c0816`; тесты оставлены) — **11 failed, 311 passed**: ship manual,
  disabled без трека, CDEK created/in_transit, read-only+history,
  page integration, 401/404/400/409/429 — `evidence/red-web.txt`.
- GREEN после восстановления `src` — **322/322** web,
  `evidence/green-web.txt`.

## Что сделано

- `AdminDeliveryCard.tsx`:
  - секция «Отправка» для `paid`: поле трека для manual, кнопка
    «Отметить отправленным»; button `aria-disabled` + `aria-describedby`
    с hint без трека/CDEK handoff; manual body `{trackNumber}`, CDEK —
    без body.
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
  `copy_pending`.
- `apps/web/e2e/a11y.spec.ts` — admin paid/shipped scans 320/1440
  light/dark.

## Copy и legal

- Draft: `evidence/copy-draft.txt`, статус `copy_pending`; ключи не
  финализированы, Copywriter review не-автора — later.
- `Text: .scrum/sprints/5/tasks/S5-c-b2a/evidence/copy-draft.txt`.
- `slop-check`: OK; `motif-check`: OK.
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
| `pnpm --filter @localhand/web test` | 0 | 322/322, 38 files |
| `pnpm check:i18n` | 0 | baseline 0, 0 Cyrillic finds |
| `playwright test -g "lifecycle"` (`LIFECYCLE_A11Y=1`) | 0 | 1 passed |
| `pnpm verify` (`DATABASE_URL_TEST`) | 0 | web 322, api 442, shared 171, openspec 11 |
| `git diff --check main...HEAD` | 0 | clean |
| tracked files (`check:public`) | 0 | 1241 (final tree) |

## Риски и границы

- Manual track в ship-поле должен совпадать с сохранённым; mismatch — 400
  `track_mismatch`, delivery не меняется.
- CDEK ship недоступен до `in_transit`/`delivered`; `created` — 409.
- Browser e2e ship — C-B2b/D4, не в этом PR; evidence jsdom + axe.
- Seller deliver/evidence upload/ack — C-B2b, вне PR.
- API/spec/11/state/board не менялись.

## Files

- `apps/web/src/components/admin/AdminDeliveryCard.tsx`
- `apps/web/src/pages/AdminOrdersPage.test.tsx`
- `apps/web/src/components/admin/AdminDeliveryCard.test.tsx`
- `apps/web/src/lib/api.ts`, `apps/web/src/lib/queries.ts`
- `apps/web/e2e/a11y.spec.ts`
- `packages/i18n/src/resources/ru.ts`
- `.scrum/sprints/5/tasks/S5-c-b2a/*`
