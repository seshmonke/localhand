# Report: S5-c-b1 — buyer lifecycle actions

> **Context:** `status: done` · `updated: 2026-11-30` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-c-b1` · `change: 08-order-lifecycle` ·
> `tier: T1` · `branch: task/S5-c-b1-buyer-actions` · `base: 661335a` ·
> links: [brief](brief.md) · [spec](../../../../openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md) ·
> [design](../../../../openspec/changes/08-order-lifecycle/design.md) ·
> [handoff](handoff.md)

## Итог

C-B1 buyer actions реализованы в web: подтверждение получения только для
CDEK `delivered`; manual — hint без кнопки; acknowledgment трёх scope для
manual; чтение evidence с https-only preview. Seller actions, API, spec,
11, state/board не менялись.

- Size additions: **824** code+tests (≤1200), deletions 0.
- Tests: web **309/309**; api 442; shared 171; i18n 4; openspec 11.
- `pnpm verify` — 0; i18n baseline 0; axe lifecycle — pass.
- Copy keys — `copy_pending`, Copywriter review не-автора ещё не пройден.
- Terms — draft, legal OPEN (`apps/web/src/lib/terms.ts`).

## AC

| AC | Результат | Evidence |
|---|---|---|
| C1 RED: web-тесты падают на confirm, ack, evidence, 409/429 | pass: 9 failed / 300 passed против pre-fix `src` | `evidence/red-web.txt` |
| Confirm только CDEK `delivered`; manual — hint без кнопки; POST deliver; replay/409/429 refetch; 401/404 | pass | `evidence/green-web.txt` |
| Buyer ack: 3 непредзаполненных чекбокса, optional return_policy, 3 POST по scope с общими termsVersion/termsHash, acknowledged:true, ошибки/повтор | pass | `evidence/green-web.txt` |
| Terms draft: `termsVersion/termsHash` из `apps/web/src/lib/terms.ts`, legal OPEN | pass | `apps/web/src/lib/terms.ts` |
| Evidence read: GET buyer evidence, preview только https, track/handover без preview, loading/empty/error, no storageKey | pass | `evidence/green-web.txt` |
| C6 a11y: labels/description, disabled, focus, aria-live, axe 320/1440 light/dark | pass | `evidence/axe-lifecycle.txt` |
| Copy keys draft для Copywriter review | pass (draft) | `evidence/copy-draft.txt` |
| `pnpm verify` 0; i18n baseline 0; size ≤1200 | pass | `evidence/verify.txt`, `evidence/i18n.txt`, `evidence/size.txt` |

## RED → GREEN

- RED: финальные web-тесты против pre-fix `apps/web/src` (только `OrderPage.tsx`,
  `lib/api.ts`, `lib/queries.ts` откатаны к `661335a`; тесты и новые
  компоненты оставлены) — **9 failed, 300 passed**:
  confirm CDEK, manual hint+ack, ack 429, evidence https/no storageKey,
  evidence loading/error, confirm 401, confirm 404, confirm 409,
  confirm 429 — `evidence/red-web.txt`.
- GREEN после восстановления `src` — **309/309** web,
  `evidence/green-web.txt`.

## Что сделано

- `apps/web/src/components/orders/BuyerDeliveryActions.tsx` — двухшаговое
  подтверждение получения; кнопка только для `delivery.provider === "cdek"`
  и `delivery.status === "delivered"` при `order.status === "shipped"`;
  manual — hint «Заказ подтверждает продавец после передачи товара.»;
  409/429 → refetch detail/events + сообщение; 401/404 — без retry;
  focus на первом действии после раскрытия, `aria-live` на статусе.
- `apps/web/src/components/orders/ManualDeliveryAck.tsx` — три
  непредзаполненных чекбокса (`platform_role`, `seller_terms`,
  `pii_transfer`), optional `return_policy`; submit disabled, пока не
  отмечены все три; последовательные POST по scope с общими
  `termsVersion/termsHash`, `acknowledged: true`; `aria-describedby`,
  `aria-live`, ошибка/повтор без потери введённого.
- `apps/web/src/components/orders/OrderEvidenceCard.tsx` — GET
  `/orders/:id/manual-evidence`; loading/empty/error+retry, 429 hint;
  preview-ссылка только для `https://`; `track`/`handover_code` без
  preview; `storageKey` не рендерится и не логируется.
- `apps/web/src/lib/terms.ts` — draft `BUYER_TERMS_VERSION`,
  `BUYER_TERMS_HASH`; комментарий legal OPEN, не опубликованная оферта.
- `apps/web/src/lib/api.ts`, `lib/queries.ts` — `confirmOrderDelivery`,
  `acknowledgeOrder`, `fetchOrderManualEvidence`, `useOrderEvidenceQuery`.
- `apps/web/src/pages/OrderPage.tsx` — блоки действий/manual ack/evidence
  подключены к read-path C-A; API/spec не менялись.
- `packages/i18n/src/resources/ru.ts` — 33 ключа в блоке `copy_pending`.

## a11y (C6)

- Чекбоксы — нативные `input type=checkbox` внутри `label`, описание
  через `aria-describedby`; submit `disabled` до трёх отметок; focus
  переводится на первое действие подтверждения; результаты — `aria-live`.
- Axe lifecycle: shipped manual (actions hint + ack form + evidence) и
  delivered, 320/1440, light/dark — 0 serious/critical,
  `evidence/axe-lifecycle.txt`.

## Copy и legal

- Ключи не финализированы: статус `copy_pending`, точные формулировки —
  на review Copywriter не-автора; `Text: evidence/copy-draft.txt`.
- `termsVersion/termsHash` — черновые; юридические формулировки OPEN,
  за опубликованную оферту не выдаются.
- `slop-check`: OK; `motif-check`: «врем» — false positive (состояние,
  не мотив), зафиксировано в `evidence/motif.txt`; повтор «условия»
  устранён.
- `docs/design/copy-decisions.md` не менялся: запись появится после
  финального review, не в этом PR.

## Проверки

| Команда | Exit | Результат |
|---|---|---|
| `pnpm --filter @localhand/web test` | 0 | 309/309, 37 files |
| `pnpm check:i18n` | 0 | baseline 0, 0 Cyrillic finds |
| `playwright test -g "lifecycle"` (`LIFECYCLE_A11Y=1`) | 0 | 1 passed |
| `pnpm verify` (`DATABASE_URL_TEST`) | 0 | web 309, api 442, shared 171, openspec 11 |
| `git diff --check main...HEAD` | 0 | clean |
| tracked files (`check:public`) | 0 | 1220 (final tree) |

## Риски и границы

- Manual evidence endpoint отдаёт подписанный URL; UI доверяет только
  `https://` и не показывает storage key.
- `delivery card hidden new/payment_pending` — решение PO/brief, не
  менялось.
- Seller actions (ship/deliver/upload/ack) — C-B2, вне этого PR.
- Detail-payment 429 hint — P3, owner Frontend, срок C-B2/D4.

## Files

- `apps/web/src/components/orders/BuyerDeliveryActions.tsx`
- `apps/web/src/components/orders/ManualDeliveryAck.tsx`
- `apps/web/src/components/orders/OrderEvidenceCard.tsx`
- `apps/web/src/lib/api.ts`, `apps/web/src/lib/queries.ts`,
  `apps/web/src/lib/terms.ts`
- `apps/web/src/pages/OrderPage.tsx`,
  `apps/web/src/pages/OrderPage.test.tsx`
- `packages/i18n/src/resources/ru.ts`
- `.scrum/sprints/5/tasks/S5-c-b1/*`
