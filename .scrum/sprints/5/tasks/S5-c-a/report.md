# Report: Task S5-c-a — lifecycle UI read path + copy (C-A)

> **Context:** `status: done (copy review applied)` · `updated: 2026-11-30` ·
> `owner: scrum-worker` · `sprint: 5` · `task: S5-c-a` ·
> `change: 08-order-lifecycle` · links: [brief](brief.md) ·
> [handoff](handoff.md) · [evidence](evidence/)

## Итог для координатора (≤ 10 строк)

- Статус: **C-A done, read-only**, copy review #122 applied; C-B actions не трогал.
- Сделано: shipped/delivered/seller_reported labels, buyer history
  `<ol>/<time>`, seller-managed hint, badge priority, pay only `new`,
  delivery card paid+, paid-or-later fallback, 429 hint+retry; 409 payment
  conflict refetch, lists/cards.
- Commit: см. handoff (SHA возвращён); push — оркестратор.
- Evidence: [evidence/](evidence/).
- Size additions: **698** code+tests (≤1200).
- Tests: web 300/300; verify 0; axe buyer 1 passed; axe lifecycle shipped+
  delivered passed (env fixture, sellerReported chip).
- Copy: Copywriter review applied; `slop-check` clean; `motif-check` — один
  false-positive «врем» (state «временно недоступен»), строки по review.
- Blockers: C-B actions — отдельный PR.
- Doc change: `docs/design/copy-decisions.md` (T0); host docs unchanged.

## AC и evidence

| AC | Проверка | Результат | Ссылка |
|---|---|---|---|
| C1 RED | main UI + новые тесты: 14 failed, 281 passed | pass (RED) | `evidence/red-web.txt` |
| C2 keys | `order.status.shipped/delivered`, `order.lifecycle.*`, `delivery.status.sellerReported` (NBSP), `delivery.sellerManaged.hint` | Copywriter review applied | `evidence/copy-draft.txt`, `slop.txt`, `motif.txt` |
| C3 buyer read | badge shipped/delivered over payment, track, «Доставка продавцом» + hint, history `<ol>/<time>`, 401 session, 404-history generic error, 429/loading/error, no actions | pass | `evidence/green-web.txt` |
| C5 lists/cards | shipped/delivered labels, paid-or-later fallback, pay only `new`, delivery card paid+ (PO/brief decision), seller_reported, 429 hint+refetch | pass | `evidence/green-web.txt` |
| C6 a11y/typography | axe buyer pages 320/1440 light/dark; lifecycle shipped/delivered axe incl sellerReported chip; `<time dateTime>` | pass | `evidence/axe-a11y.txt`, `evidence/axe-lifecycle.txt` |
| C7 verify | `pnpm verify` 0; openspec 11; i18n baseline 0 | pass | `evidence/verify.txt` |

## TDD / ATDD

- RED: финальные тесты против pre-fix `apps/web/src` — 20 failed,
  280 passed (loading/401/404/hint/empty/labels/visibility) —
  `evidence/red-web-final.txt`.
- GREEN: 300/300 web; API unaffected 442; verify 0; e2e manual fallback 1
  passed.
- C-B actions не добавлялись и не тестировались.

## Review fixes (final copy review)

- P1: 404 history больше не рендерит «Заказ не найден» внутри загруженного
  заказа; generic `order.lifecycle.error` + retry. `OrderNotFound` — только
  для 404 страницы заказа.
- P3: empty history assertion; hint только manual/seller_reported;
  motif false-positive «врем» зафиксирован.

## Copy keys (review applied)

`order.status.shipped`, `order.status.delivered`,
`order.lifecycle.title/loading/error/rateLimited/empty/event/actor.buyer/
actor.seller`, `delivery.status.sellerReported` (NBSP), `delivery.status.manual`
(new value), `delivery.sellerManaged.hint`, `payment.read.rateLimited`.
Тексты: `evidence/copy-draft.txt`; Copywriter review applied.

## Изменения

- `apps/web/src/components/orders/order-status.ts` (+test) — все статусы.
- `DeliverySummaryCard.tsx` (+test) — seller_reported, seller-managed hint.
- `OrderPage.tsx` (+test) — badge priority, paid-or-later, history,
  delivery visibility, 429; без actions.
- `OrdersPage.tsx` (+test), `AdminOrdersPage.tsx` (+test),
  `AdminOrderPage.tsx` — lists/fallback/delivery card visibility.
- `payment-read.tsx` — paid-or-later + 429 hint.
- `lib/api.ts`, `lib/queries.ts` — order events read.
- `packages/i18n/src/resources/ru.ts` — draft keys.
- `apps/web/e2e/a11y.spec.ts` — buyer order page + lifecycle axe (env-gated
  delivery-less fixture).
- API/spec/11 не тронуты; trace board/state/sprint — SM-коммит: PR #123,
  review (не код C-A).

## Проверки

| Команда | Exit | Вывод (хвост) |
|---|---:|---|
| `pnpm verify` (DATABASE_URL_TEST) | 0 | web 300, api 442, shared 171, openspec 11 |
| `pnpm check:i18n` | 0 | baseline 0 |
| `playwright test e2e/a11y.spec.ts` | 0 | buyer pages 1 passed, lifecycle skipped |
| `LIFECYCLE_A11Y=1 … -g lifecycle` | 0 | lifecycle axe passed |
| `playwright test -g "manual fallback"` | 0 | 1 passed |
| tracked files (check:public) | 0 | 1202 |
| `git diff --check main...HEAD` | 0 | clean |

## Doc change и drift

- `docs/design/copy-decisions.md`: C-A hint/rate-limit/sellerReported
  entry (T0, applied).
- Stale claims: none.
- C-B: confirm/ack/evidence/seller actions — не заявлены.

## Handoff

- Осталось: C-B actions; D4 full browser e2e; `Text:` в PR со ссылкой
  на copy-decisions.
- Грабли: axe lifecycle требует delivery-less fixture
  (`LIFECYCLE_A11Y=1`), иначе skip.
- Следующий шаг: C-B actions → D4.

## Блокеры

- Push не выполнялся — SHA у оркестратора.
