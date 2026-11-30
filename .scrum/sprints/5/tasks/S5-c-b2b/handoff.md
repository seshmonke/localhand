# Handoff: S5-c-b2b — seller deliver, evidence and ack

> **Context:** `status: review` · `updated: 2026-12-01` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-c-b2b` · `change: 08-order-lifecycle` ·
> `branch: task/S5-c-b2b-seller-deliver` · `base: 5c577ee` ·
> links: [brief](brief.md) · [report](report.md) ·
> [spec](../../../../../openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md)

## Состояние

Готово к review. Seller deliver/evidence/ack в `/admin/orders/:id` за
флагом `VITE_SELLER_DELIVER_ACTIONS_ENABLED=false`. Manual — только
`seller_reported` + evidence + seller ack; CDEK — только delivery
`delivered`. Ship C-B2a не менялся. C-B2b/D4 browser e2e — отдельно.

- Web **356/356**; `pnpm verify` 0; i18n baseline 0 (750 keys);
  size **1086** additions / 39 deletions (≤1200); axe off/on pass.
- Copy keys — `copy_pending`, legal OPEN; `SELLER_ACK_VERSION/HASH` draft, handover PBI.
- API и дельта change 08 изменены для разделения buyer/seller ack:
  нужен независимый T2-review. Change 11 не тронут.

## Flags

| Флаг | Default | Что скрывает |
|---|---|---|
| `VITE_SELLER_DELIVER_ACTIONS_ENABLED` | `false` | весь deliver/evidence/ack блок |
| `VITE_MANUAL_EVIDENCE_FILES_ENABLED` | `false` | receipt/photo: типы, file input, upload |

`apps/web/.env.example`; ship C-B2a не тронут.

## Что сделано

- Manual deliver: evidence fieldset (`track`; receipt/photo при files
  flag), track prefilled/read-only, file, seller ack; submit disabled
  без evidence/ack; Web Crypto sha256; file upload-url → PUT → storageKey;
  `POST /seller/orders/:id/deliver`; 409/429 refetch; read-only после
  delivered.
- CDEK deliver: кнопка только при delivery `delivered`, иначе
  disabled + hint.
- `SELLER_ACK_VERSION/HASH` из текста ack (`lib/terms.ts`), buyer
  `BUYER_TERMS_*` отдельно; API сверяет canonical policies, body несёт
  только seller fields; legal OPEN.
- a11y: fieldset/legend, labels/hints, focus, disabled, aria-live;
  axe admin shipped 320/1440 light/dark off/on (+ files).

## Проверить ревьюеру

1. Flag off: на `/admin/orders/:id` shipped нет deliver/evidence/ack UI;
   ship C-B2a на месте.
2. Flag on manual: track prefilled/read-only, без evidence/ack submit
   disabled; sha256 64 hex; file — upload-url → PUT → storageKey; files
   off — receipt/photo отсутствуют; handover скрыт.
3. CDEK: deliver доступен только при delivery `delivered`; иначе hint;
   409/429 показывают сообщение и перезапрашивают order/events/delivery.
4. После delivered: actions исчезают, badge «Доставлен».
5. Copy: `evidence/copy-review.md` — Copywriter APPROVE (copy), `copy_pending`, legal OPEN;
   `SELLER_ACK_VERSION/HASH` draft не выдан за оферту; handover PBI.
6. Legal OPEN: seller ack не покрывает памятку/срок; owner lawyer/PO;
   path — памятка/clause + SLA/{{deadline}}/опоздавшая отправка; snapshot/
   version в UI — до launch lawyer.
7. Size 1086/39 ≤1200.

## Команды

```bash
pnpm --filter @localhand/web test
pnpm check:i18n

# axe, flags off
LIFECYCLE_A11Y=1 pnpm --filter @localhand/web exec playwright test e2e/a11y.spec.ts -g lifecycle

# axe, flags on: dev с VITE_SELLER_DELIVER_ACTIONS_ENABLED=true и
# VITE_MANUAL_EVIDENCE_FILES_ENABLED=true
LIFECYCLE_A11Y=1 EXPECT_SELLER_DELIVER_UI=1 EXPECT_SELLER_FILES_UI=1 \
  pnpm --filter @localhand/web exec playwright test e2e/a11y.spec.ts -g lifecycle

DATABASE_URL_TEST=... pnpm verify
```

## Evidence

| Проверка | Exit | Результат |
|---|---|---|
| web tests | 0 | 356/356 |
| RED против pre-fix src | 1 | suite не загружается + page deliver fail |
| i18n | 0 | baseline 0, 747 keys |
| axe lifecycle, flags off | 0 | 1 passed |
| axe lifecycle, flags on | 0 | 1 passed |
| `pnpm verify` | 0 | web 356, api 443, shared 171, openspec 11; 1266 tracked |
| size additions | — | 1086 / 39 deletions |

## Следующее

- Review PR не-автором; Copywriter/lawyer — `copy_pending`/legal OPEN.
- C-B2b/D4 browser e2e deliver/evidence.
- Detail-payment 429 hint — P3, owner Frontend.
- `delivery card hidden new/payment_pending` — PO/brief решение.
