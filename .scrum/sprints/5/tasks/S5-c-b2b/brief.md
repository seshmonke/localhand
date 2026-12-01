# Brief: S5-c-b2b — seller deliver, evidence and ack

> **Context:** `status: active` · `updated: 2026-12-01` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-c-b2b` · `change: 08-order-lifecycle` ·
> links: [spec](../../../../../openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md) ·
> [design](../../../../../openspec/changes/08-order-lifecycle/design.md) ·
> [tasks](../../../../../openspec/changes/08-order-lifecycle/tasks.md) ·
> [copywriting](../../../../../docs/design/copywriting.md) ·
> [research](../S5-RESEARCH-entities/research.md)

## Objective

C-B2b: seller deliver — manual evidence + seller ack, CDEK deliver;
всё за флагом `VITE_SELLER_DELIVER_ACTIONS_ENABLED=false` до
research/council и lawyer. T2 после изменения контракта seller deliver:
buyer и seller подтверждают разные документы, их версии и хеши разделены.
Серверный контракт и дельта change 08 входят в независимое ревью.

## AC

- [ ] C1 RED: seller-тесты падают на deliver action, evidence, ack,
  flags off/on, 409/429.
- [ ] Manual deliver: только `seller_reported` + evidence
  (`track`; `receipt`/`photo` только при
  `VITE_MANUAL_EVIDENCE_FILES_ENABLED=true`); seller ack
  (`sellerAcknowledged`, termsVersion/hash); `POST /seller/orders/:id/deliver`;
  replay/409/429; read-only после delivered.
- [ ] Evidence upload: track — ref + sha256 (Web Crypto); file —
  upload-url, PUT, storageKey + sha256; files disabled — скрыть receipt/
  photo; 409/400; ошибки без потери формы.
- [ ] CDEK deliver: только delivery `delivered`; иначе disabled/hint;
  `POST /seller/orders/:id/deliver`; 409/429.
- [ ] Flags: `VITE_SELLER_DELIVER_ACTIONS_ENABLED=false` скрывает все
  deliver/evidence/ack actions; ship (C-B2a) не трогать; tests off/on.
- [ ] C6 a11y: labels/fieldset/focus/disabled/aria-live; axe 320/1440
  light/dark off/on.
- [ ] C2 copy — draft `copy_pending`, legal OPEN; Copywriter review;
  `Text:`; terms draft, не выдавать за оферту.
- [ ] Handover-код не показывать до появления потока выдачи кода.
- [ ] API: проверить независимые версии buyer/seller, отсутствие buyer ack
  и несовпадение хеша; сохранить authz и replay.
- [ ] Не менять `openspec/specs/` и change 11; состояние пишет SM.
  `pnpm verify` 0; i18n baseline 0; size ≤1200; иначе NEEDS_SPLIT.
- [ ] report/handoff/evidence в `.scrum/sprints/5/tasks/S5-c-b2b/`.

## owns

`apps/web/src/pages/AdminOrderPage.tsx`, `components/admin/AdminDeliveryCard.tsx`,
`lib/api|queries|terms|features`, related tests/e2e,
`packages/i18n/src/resources/ru.ts`, task evidence.
