# Brief: S5-1a-b2 — lifecycle manual evidence/ack/S3 (B2)

> **Context:** `status: active` · `updated: 2026-11-30` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-1a-b2` · `change: 08-order-lifecycle` ·
> links: [spec](../../../../openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md) ·
> [design](../../../../openspec/changes/08-order-lifecycle/design.md) ·
> [tasks](../../../../openspec/changes/08-order-lifecycle/tasks.md) ·
> [threat](../../../../docs/quality/threat-model.md)

## Objective

PR B2 поверх merged B1 `0da8b62`: manual evidence/ack/S3, B3a/B4a/B4b/B6.
B1-тесты не ослаблять; T2; TDD RED→GREEN.

## AC (B2)

- [ ] Seller manual deliver `POST /seller/orders/:id/deliver` только с
  `evidenceType/ref/sha256/sellerAcknowledged/termsVersion/hash`; buyer ack
  `platform_role|seller_terms|pii_transfer`; без evidence/ack — 409.
- [ ] В одной tx: order `shipped→delivered`, delivery
  `seller_reported→delivered`, `delivery_events`, `order_manual_evidence`,
  seller ack; replay 200 без второго события.
- [ ] `POST /orders/:id/acknowledge`: 3 обязательных scope,
  `return_policy` optional, version/hash, idempotent, без PII.
- [ ] `POST /seller/orders/:id/manual-evidence/upload-url`: private key
  `manual-evidence/{orderId}/{uuid}`, presigned https PUT TTL 10 мин;
  `MANUAL_EVIDENCE_FILES_ENABLED=false`/неполный S3 → 409.
- [ ] `GET .../manual-evidence` buyer/own seller: 404 scoped; DTO
  `type/createdAt/previewUrl`, без `storage_key/sha256/actor`; signed GET
  TTL 5 мин только для clean; deleted не отдаётся.
- [ ] `paid` auto-deliver → 409 `order_not_shipped`; 429 не меняет state.
- [ ] B6: поздний/повторный webhook не меняет lifecycle; новый ключ на
  shipped/delivered — 409; reconcile/manual_review не трогают lifecycle.
- [ ] Deferred: binary cookie 401 (не 500/429), events API cap 50.
- [ ] `pnpm verify` 0; openspec 08 valid; i18n baseline 0; diff-check;
  size ≤1200 (цель ~900).

## owns

`apps/api/src/orders/*` (lifecycle service/route, storage, tests),
`apps/api/src/delivery/shipment.service.ts`, `apps/api/src/app.ts`,
`apps/api/src/env.ts`, `packages/shared/src/contracts/order*.ts`,
AWS S3 deps, tests/evidence/task files.

## Не трогать

UI (C), change 11, `openspec/specs/`, state/board/README; B1 AC не
ослаблять; не менять B1-контракты кроме B2 DTO.
