# Report: S5-c-b2b — seller deliver, evidence and ack

> **Context:** `status: review` · `updated: 2026-12-01` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-c-b2b` · `change: 08-order-lifecycle` ·
> `tier: T2` · `branch: task/S5-c-b2b-seller-deliver` · `base: 5c577ee` ·
> links: [brief](brief.md) · [spec](../../../../../openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md) ·
> [design](../../../../../openspec/changes/08-order-lifecycle/design.md) ·
> [handoff](handoff.md)

## Итог

C-B2b seller deliver реализован: manual deliver после `seller_reported`
с evidence и seller ack; CDEK deliver только после delivery `delivered`;
всё за `VITE_SELLER_DELIVER_ACTIONS_ENABLED=false`. Ship C-B2a не менялся.
Files-gate `VITE_MANUAL_EVIDENCE_FILES_ENABLED=false` скрывает receipt/
photo; track работает всегда; handover скрыт до генератора (PBI).

- Size additions: **1094** code+tests (≤1200), deletions 39.
- Tests: web **356/356**; api 443; shared 171; i18n 4; openspec 11.
- `pnpm verify` — 0; i18n baseline 0 (750 keys); axe off/on — pass.
- Copy keys — `copy_pending`, legal OPEN; terms draft.
- После синхронизации с `main` (`5c577ee`) оркестратор повторил `pnpm verify`
  на отдельной тестовой PostgreSQL 18 и `openspec validate 08-order-lifecycle
  --strict`: оба exit 0. [Команды и результаты](evidence/verify-resume.txt).

## Review fixes (Copywriter 7 P1 + 10 P2)

- P1 API: shared `terms-policy.ts` — immutable `BUYER_TERMS_POLICY` и
  `SELLER_ACK_POLICY`; web `lib/terms.ts` реэкспортирует, не дублирует.
  `acknowledge` сверяет version/hash с buyer policy; seller manual deliver
  сверяет seller policy и ищет buyer ack только по buyer policy.
  `buyerTerms*` убраны из body/type/UI. Shared schema, route/service, DB
  tests, web mocks, spec/design 08 обновлены. Authz/replay не ослаблены.
- P1 gate: `MANUAL_DELIVERY_API_ENABLED=false` default; buyer ack и
  seller manual deliver → 409 `manual_delivery_disabled` без мутаций;
  CDEK deliver/ship/read/history не блокируются. Env/app/route/service,
  shared error code, web copy. Тесты gate off/on и CDEK/ship.
- P1 UI: `termsNote` → «Подтверждение продавца» (legal-статус только в
  комментарии/draft); ack переписан; отдельные `description.cdek`/
  `description.cdek.ready`/`description.manual`; `buyerAckRequired` при
  своём чекбоксе и 409; handover скрыт (PBI); отдельные
  `SELLER_ACK_VERSION/HASH`.
- P2: СДЭК в error/hint; `cdekWaiting`, `refHint`, fileHint (фото посылки/
  квитанции), fileSize/invalid с действием; трек prefilled/read-only;
  hint — первое незаполненное; `aria-required` на ack; success notice
  вынесен в `AdminOrderPage`; pending «Сохраняем…».
- Copy P1: `description.cdek` waiting «Статус доставки обновляется по
  данным СДЭК.», `description.cdek.ready` — сообщение о доставке;
  `manualWaiting`/`shipmentRequired` переписаны без «отметьте».
- P3: NBSP в «10 МБ» и «о защите»; `.env.example` — 4 флага и
  зависимость seller deliver → buyer ack; filesDisabled «Используйте
  трек.».
- Зависимость: `VITE_SELLER_DELIVER_ACTIONS_ENABLED` требует
  `VITE_MANUAL_DELIVERY_ACK_ENABLED` (buyer ack); оба default `false`,
  не включались.
- PBI: `handover_code` в UI скрыт — нет генератора/поля; отдельный PBI
  на генератор и evidence UI.

## AC

| AC | Результат | Evidence |
|---|---|---|
| C1 RED: seller-тесты падают на deliver action, evidence, ack, flags off/on, 409/429 | pass: pre-fix `src` не содержит `AdminDeliverCard`, suite не загружается; page deliver test падает | `evidence/red-web.txt` |
| Manual deliver: только `seller_reported` + evidence (track; receipt/photo при files flag); sellerAcknowledged + SELLER_ACK_VERSION/HASH; POST deliver; replay/409/429; read-only после delivered | pass | `evidence/green-web.txt` |
| API P1: seller deliver body только seller `termsVersion/Hash`; buyer ack ищется по canonical `BUYER_TERMS_POLICY`; seller policy сверяется; stale/mismatch → 409 без записи | pass | `apps/api/src/orders/order-lifecycle.route.db.test.ts` |
| API gate: `MANUAL_DELIVERY_API_ENABLED=false` блокирует buyer ack и seller manual deliver без мутаций; CDEK deliver/ship не затронуты | pass | `evidence/red-server-ack.txt`, `apps/api/src/orders/order-lifecycle.route.db.test.ts` |
| Evidence upload: track ref (prefilled/read-only) + sha256 (Web Crypto); file upload-url → PUT → storageKey+sha256; files off — receipt/photo скрыты; 409/400 | pass | `evidence/green-web.txt` |
| CDEK deliver: только delivery `delivered`; иначе disabled/hint; 409/429 | pass | `evidence/green-web.txt` |
| Flag `VITE_SELLER_DELIVER_ACTIONS_ENABLED=false` скрывает все deliver/evidence/ack actions; ship не тронут; tests off/on | pass | `evidence/green-web.txt`, `apps/web/.env.example` |
| C6 a11y: labels/fieldset/focus/disabled/aria-live; axe 320/1440 light/dark off/on | pass | `evidence/axe-lifecycle-off.txt`, `evidence/axe-lifecycle-on.txt` |
| C2 copy — `copy_pending` (legal OPEN), Copywriter APPROVE copy-only; `Text:` | pass | `evidence/copy-review.md` |
| API и дельта change 08 изменены для разделения buyer/seller ack; change 11 не тронут; verify 0; i18n 0; size ≤1200 | к независимому T2-ревью | `evidence/verify.txt`, `evidence/i18n.txt`, `evidence/size.txt` |

## RED → GREEN

- RED API: stale/gate tests против pre-fix API — 2 failed, 18 passed;
  `evidence/red-server-ack.txt`.
- RED web: финальные тесты против pre-fix `apps/web/src` — suite
  `AdminDeliverCard` не загружается, page deliver test падает;
  `evidence/red-web.txt`.
- GREEN после восстановления — **349/349** web,
  `evidence/green-web.txt`.

## Что сделано

- `AdminDeliverCard.tsx` — deliver-блок только для `shipped` и только
  при `VITE_SELLER_DELIVER_ACTIONS_ENABLED=true`:
  - manual: evidence fieldset (`track`; receipt/photo при files flag),
    track prefilled/read-only, file, seller ack; submit disabled без
    evidence/ack;
  - track sha256 — Web Crypto; file: upload-url → PUT → storageKey +
    sha256; ошибки файла без потери формы;
  - CDEK: кнопка только при delivery `delivered`, иначе hint;
  - 409/429 invalidate order/events/delivery; 401/404; success.
- `AdminOrderPage.tsx` — `AdminDeliverCard` для shipped; ship C-B2a
  не менялся.
- `lib/api.ts` — `deliverSellerOrder`, `createSellerManualEvidenceUpload`,
  `uploadManualEvidenceFile`, `SellerDeliverBody`.
- `lib/features.ts` — `isSellerDeliverActionsEnabled`,
  `isManualEvidenceFilesEnabled`.
- `lib/terms.ts` — `SELLER_ACK_VERSION/HASH` из текста ack; buyer
  `BUYER_TERMS_*` отдельно; legal OPEN.
- `packages/shared` — `SellerDeliverBodySchema` с buyer/seller полями.
- `apps/api` — route/service: buyer ack проверяется по buyer-полям,
  seller ack row — по seller; DB tests (buyer v1 vs seller seller-v1).
- `packages/i18n` — ключи `admin.deliver.*`; handover-ключи убраны;
  `copy_pending`.
- `apps/web/e2e/a11y.spec.ts` — admin shipped scan проверяет deliver UI
  off/on и files UI.

## Flags

| Флаг | Default | Что скрывает |
|---|---|---|
| `VITE_SELLER_DELIVER_ACTIONS_ENABLED` | `false` | весь deliver/evidence/ack блок |
| `VITE_MANUAL_EVIDENCE_FILES_ENABLED` | `false` | receipt/photo: типы, file input, upload |

- `apps/web/.env.example` обновлён: 4 флага + зависимость seller deliver
  → buyer ack; handover не обещается.
- Ship C-B2a (`VITE_*` ship) не менялся.

## Copy и legal

- Draft: `evidence/copy-draft.txt`, `copy_pending`; Copywriter одобрил
  текст в рамках выключенных по умолчанию флагов; legal OPEN.
- `SELLER_ACK_VERSION/HASH` — draft от текста ack, не buyer hash и не
  опубликованная оферта; seller ack не выдаётся за финальные условия.
- Legal OPEN: seller ack не покрывает памятку и срок (scenario 08);
  owner lawyer/PO; path: документ-памятка/clause + SLA/{{deadline}}/
  опоздавшая отправка; AC не закрывать. Snapshot/version в UI — до launch
  lawyer.
- `slop-check`: OK; `motif-check`: «доставки» — false positive
  (доменное слово в отдельных строках), `evidence/motif.txt`.
- `Text: .scrum/sprints/5/tasks/S5-c-b2b/evidence/copy-review.md`.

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
| `pnpm --filter @localhand/web test` | 0 | 356/356, 39 files |
| `pnpm check:i18n` | 0 | baseline 0, 747 keys |
| `playwright test -g "lifecycle"` (flags off) | 0 | 1 passed |
| `playwright test -g "lifecycle"` (flags on) | 0 | 1 passed |
| `pnpm verify` (`DATABASE_URL_TEST`) | 0 | web 356, api 443, shared 171, openspec 11 |
| `git diff --check main...HEAD` | 0 | clean |
| tracked files (`check:public`) | 0 | 1266 (final tree) |

## Риски и границы

- Deliver actions hidden by default до research/council и lawyer; зависимость от buyer ack flag зафиксирована, флаги не включались.
- Receipt/photo upload только при files flag; server-side files gate и
  AV — API B2, UI не ослабляет.
- `handover_code` (PBI): UI скрыт, API поддерживает; owner SM backlog,
  срок — backlog Sprint 6+; нужен генератор/поле и отдельный Copywriter
  review.
- Browser e2e deliver — D4, не в этом PR; evidence jsdom + axe.
- `delivery card hidden new/payment_pending` — PO/brief решение.
- API/spec 08 изменены ship-blocker fix; change 11 не тронут; trace board/state/sprint — внешний SM-коммит
  `02f7de9`, не код C-B2b.

## Files

- `apps/web/src/components/admin/AdminDeliverCard.tsx`
- `apps/web/src/components/admin/AdminDeliverCard.test.tsx`
- `apps/web/src/pages/AdminOrderPage.tsx`
- `apps/web/src/pages/AdminOrdersPage.test.tsx`
- `apps/web/src/lib/api.ts`, `lib/features.ts`, `lib/terms.ts`
- `apps/web/e2e/a11y.spec.ts`, `apps/web/.env.example`
- `apps/api/src/orders/order-lifecycle.route.ts`,
  `apps/api/src/orders/order-lifecycle.service.ts`,
  `apps/api/src/orders/order-lifecycle.route.db.test.ts`
- `packages/shared/src/contracts/order.ts`
- `openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md`,
  `openspec/changes/08-order-lifecycle/design.md`
- `packages/i18n/src/resources/ru.ts`
- `.scrum/sprints/5/tasks/S5-c-b2b/*`
