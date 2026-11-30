# Report: S5-c-b2b — seller deliver, evidence and ack

> **Context:** `status: done` · `updated: 2026-12-01` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-c-b2b` · `change: 08-order-lifecycle` ·
> `tier: T1` · `branch: task/S5-c-b2b-seller-deliver` · `base: 5755672` ·
> links: [brief](brief.md) · [spec](../../../../openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md) ·
> [design](../../../../openspec/changes/08-order-lifecycle/design.md) ·
> [handoff](handoff.md)

## Итог

C-B2b seller deliver реализован: manual deliver после `seller_reported`
с evidence и seller ack; CDEK deliver только после delivery `delivered`;
всё за `VITE_SELLER_DELIVER_ACTIONS_ENABLED=false`. Ship C-B2a не менялся.
Files-gate `VITE_MANUAL_EVIDENCE_FILES_ENABLED=false` скрывает receipt/
photo; track/handover работают всегда.

- Size additions: **772** code+tests (≤1200), deletions 0.
- Tests: web **349/349**; api 442; shared 171; i18n 4; openspec 11.
- `pnpm verify` — 0; i18n baseline 0 (746 keys); axe off/on — pass.
- Copy keys — `copy_pending`, legal OPEN; terms draft.

## AC

| AC | Результат | Evidence |
|---|---|---|
| C1 RED: seller-тесты падают на deliver action, evidence, ack, flags off/on, 409/429 | pass: pre-fix `src` не содержит `AdminDeliverCard`, suite не загружается; page deliver test падает | `evidence/red-web.txt` |
| Manual deliver: только `seller_reported` + evidence (track/handover; receipt/photo при files flag); sellerAcknowledged + termsVersion/hash; POST deliver; replay/409/429; read-only после delivered | pass | `evidence/green-web.txt` |
| Evidence upload: track/handover ref+sha256 (Web Crypto); file upload-url → PUT → storageKey+sha256; files off — receipt/photo скрыты; 409/400 | pass | `evidence/green-web.txt` |
| CDEK deliver: только delivery `delivered`; иначе disabled/hint; 409/429 | pass | `evidence/green-web.txt` |
| Flag `VITE_SELLER_DELIVER_ACTIONS_ENABLED=false` скрывает все deliver/evidence/ack actions; ship не тронут; tests off/on | pass | `evidence/green-web.txt`, `apps/web/.env.example` |
| C6 a11y: labels/fieldset/focus/disabled/aria-live; axe 320/1440 light/dark off/on | pass | `evidence/axe-lifecycle-off.txt`, `evidence/axe-lifecycle-on.txt` |
| C2 copy — draft `copy_pending`, legal OPEN; `Text:` | pass (draft) | `evidence/copy-draft.txt` |
| Не менять API/spec/11/state/board; verify 0; i18n 0; size ≤1200 | pass | `evidence/verify.txt`, `evidence/i18n.txt`, `evidence/size.txt` |

## RED → GREEN

- RED: финальные тесты против pre-fix `apps/web/src` (C-B2b
  `AdminDeliverCard`, правки `AdminOrderPage/api/features/terms/ru`
  отсутствуют) — suite `AdminDeliverCard` не загружается, page deliver
  test падает; `evidence/red-web.txt`.
- GREEN после восстановления — **349/349** web,
  `evidence/green-web.txt`.

## Что сделано

- `AdminDeliverCard.tsx` — deliver-блок только для `shipped` и только
  при `VITE_SELLER_DELIVER_ACTIONS_ENABLED=true`:
  - manual: evidence fieldset (`track`/`handover_code`; receipt/photo при
    files flag), ref/file, seller ack; submit disabled без evidence/ack;
  - track/handover sha256 — Web Crypto; file: upload-url → PUT →
    storageKey + sha256; ошибки файла без потери формы;
  - CDEK: кнопка только при delivery `delivered`, иначе hint;
  - 409/429 invalidate order/events/delivery; 401/404; success.
- `AdminOrderPage.tsx` — `AdminDeliverCard` для shipped; ship C-B2a
  не менялся.
- `lib/api.ts` — `deliverSellerOrder`, `createSellerManualEvidenceUpload`,
  `uploadManualEvidenceFile`, `SellerDeliverBody`.
- `lib/features.ts` — `isSellerDeliverActionsEnabled`,
  `isManualEvidenceFilesEnabled`.
- `lib/terms.ts` — `SELLER_TERMS_VERSION/HASH` из draft; legal OPEN.
- `packages/i18n` — 30 ключей `admin.deliver.*` в `copy_pending`.
- `apps/web/e2e/a11y.spec.ts` — admin shipped scan проверяет deliver UI
  off/on и files UI.

## Flags

| Флаг | Default | Что скрывает |
|---|---|---|
| `VITE_SELLER_DELIVER_ACTIONS_ENABLED` | `false` | весь deliver/evidence/ack блок |
| `VITE_MANUAL_EVIDENCE_FILES_ENABLED` | `false` | receipt/photo: типы, file input, upload |

- `apps/web/.env.example` обновлён.
- Ship C-B2a (`VITE_*` ship) не менялся.

## Copy и legal

- Draft: `evidence/copy-draft.txt`, `copy_pending`; Copywriter review
  later, legal OPEN.
- `termsVersion/termsHash` — draft, не опубликованная оферта; seller ack
  не выдаётся за финальные условия.
- `slop-check`: OK; `motif-check`: «доставки» — false positive
  (доменное слово в отдельных строках), `evidence/motif.txt`.
- `Text: .scrum/sprints/5/tasks/S5-c-b2b/evidence/copy-draft.txt`.

## a11y (C6)

- Fieldset/legend, labels/hints, focus, disabled/`aria-disabled`,
  `aria-live` для результата/ошибки.
- Axe lifecycle, flags **off**: admin shipped без deliver UI;
  320/1440 light/dark — 0 serious/critical,
  `evidence/axe-lifecycle-off.txt`.
- Axe lifecycle, flags **on** (+ files): deliver form, evidence types,
  ack; 320/1440 light/dark — 0 serious/critical,
  `evidence/axe-lifecycle-on.txt`.

## Проверки

| Команда | Exit | Результат |
|---|---|---|
| `pnpm --filter @localhand/web test` | 0 | 349/349, 39 files |
| `pnpm check:i18n` | 0 | baseline 0, 746 keys |
| `playwright test -g "lifecycle"` (flags off) | 0 | 1 passed |
| `playwright test -g "lifecycle"` (flags on) | 0 | 1 passed |
| `pnpm verify` (`DATABASE_URL_TEST`) | 0 | web 349, api 442, shared 171, openspec 11 |
| `git diff --check main...HEAD` | 0 | clean |
| tracked files (`check:public`) | 0 | 1257 (final tree) |

## Риски и границы

- Deliver actions hidden by default до research/council и lawyer.
- Receipt/photo upload только при files flag; server-side files gate и
  AV — API B2, UI не ослабляет.
- Browser e2e deliver — D4, не в этом PR; evidence jsdom + axe.
- `delivery card hidden new/payment_pending` — PO/brief решение.
- API/spec/11 не менялись; trace board/state/sprint — внешний SM-коммит
  `02f7de9`, не код C-B2b.

## Files

- `apps/web/src/components/admin/AdminDeliverCard.tsx`
- `apps/web/src/components/admin/AdminDeliverCard.test.tsx`
- `apps/web/src/pages/AdminOrderPage.tsx`
- `apps/web/src/pages/AdminOrdersPage.test.tsx`
- `apps/web/src/lib/api.ts`, `lib/features.ts`, `lib/terms.ts`
- `apps/web/e2e/a11y.spec.ts`, `apps/web/.env.example`
- `packages/i18n/src/resources/ru.ts`
- `.scrum/sprints/5/tasks/S5-c-b2b/*`
