# Report: Task S5-c-a — lifecycle UI read path + copy (C-A)

> **Context:** `status: partial (copy review pending)` · `updated: 2026-11-30` ·
> `owner: scrum-worker` · `sprint: 5` · `task: S5-c-a` ·
> `change: 08-order-lifecycle` · links: [brief](brief.md) ·
> [handoff](handoff.md) · [evidence](evidence/)

## Итог для координатора (≤ 10 строк)

- Статус: **C-A done, read-only**; C-B actions не трогал.
- Сделано: shipped/delivered/seller_reported labels, buyer history
  `<ol>/<time>`, seller-managed hint, badge priority, pay only `new`,
  delivery card paid+, paid-or-later fallback, 429/409 hints, lists/cards.
- Commit: см. handoff (SHA возвращён); push — оркестратор.
- Evidence: [evidence/](evidence/).
- Size additions: **581** code+tests (≤1200).
- Tests: web 295/295; verify 0; axe buyer 1 passed; axe lifecycle shipped+
  delivered passed (env fixture).
- Copy: новые строки — **черновик `copy_pending`**, Copywriter review
  не-автора ещё не было; `slop-check`/`motif-check` self-check clean.
- Blockers: C2 external review; C-B actions — отдельный PR.
- No doc change: UI реализует спеку 08; host-доки не менялись.

## AC и evidence

| AC | Проверка | Результат | Ссылка |
|---|---|---|---|
| C1 RED | main UI + новые тесты: 14 failed, 281 passed | pass (RED) | `evidence/red-web.txt` |
| C2 keys | `order.status.shipped/delivered`, `order.lifecycle.*`, `delivery.status.sellerReported`, `delivery.sellerManaged.hint` | draft `copy_pending` | `evidence/copy-draft.txt`, `slop.txt`, `motif.txt` |
| C3 buyer read | badge shipped/delivered over payment, track, «Доставка продавцом» + hint, history `<ol>/<time>`, 401/404/429/loading/error, no actions | pass | `evidence/green-web.txt` |
| C5 lists/cards | shipped/delivered labels, paid-or-later fallback, pay only `new`, delivery card paid+, seller_reported, 429 hint+refetch | pass | `evidence/green-web.txt` |
| C6 a11y/typography | axe buyer pages 320/1440 light/dark; lifecycle shipped/delivered axe; `<time dateTime>`; no new display surfaces | pass | `evidence/axe-a11y.txt`, `evidence/axe-lifecycle.txt` |
| C7 verify | `pnpm verify` 0; openspec 11; i18n baseline 0 | pass | `evidence/verify.txt` |

## TDD / ATDD

- RED: новые web-тесты против `main` UI — 14 failed, 281 passed
  (`order-status`, delivery labels, buyer history/manual hint, lists,
  delivery visibility); `evidence/red-web.txt`.
- GREEN: 295/295 web; API unaffected 442; verify 0.
- C-B actions не добавлялись и не тестировались.

## Copy keys (draft, copy_pending)

`order.status.shipped`, `order.status.delivered`,
`order.lifecycle.title/loading/error/rateLimited/empty/event/actor.buyer/
actor.seller`, `delivery.status.sellerReported`, `delivery.status.manual`
(new value), `delivery.sellerManaged.hint`, `payment.read.rateLimited`.
Тексты: `evidence/copy-draft.txt`; review не-автора — OPEN.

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
- API/spec/11/state/board не тронуты.

## Проверки

| Команда | Exit | Вывод (хвост) |
|---|---:|---|
| `pnpm verify` (DATABASE_URL_TEST) | 0 | web 295, api 442, shared 171, openspec 11 |
| `pnpm check:i18n` | 0 | baseline 0 |
| `playwright test e2e/a11y.spec.ts` | 0 | buyer pages 1 passed, lifecycle skipped |
| `LIFECYCLE_A11Y=1 … -g lifecycle` | 0 | lifecycle axe passed |
| `git diff --check main...HEAD` | 0 | clean |

## Doc change и drift

- `No doc change: UI реализует утверждённую спеку 08; новые строки —
  draft copy_pending, review не-автора OPEN.`
- Stale claims: none.
- C-B: confirm/ack/evidence/seller actions — не заявлены.

## Handoff

- Осталось: Copywriter review не-автора, `Text:` в PR; C-B actions;
  D4 full browser e2e.
- Грабли: axe lifecycle требует delivery-less fixture
  (`LIFECYCLE_A11Y=1`), иначе skip.
- Следующий шаг: copy review → C-B.

## Блокеры

- C2 Copywriter review не-автора (external); не выдаю строки за reviewed.
- Push не выполнялся — SHA у оркестратора.
