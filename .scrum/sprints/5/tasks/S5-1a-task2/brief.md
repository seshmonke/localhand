# S5-1a Task 2 — серверные политики, точный повтор, T2

Sprint 5 · cycle 3 · срез S5-1a, change 08-order-lifecycle · T2 ·
base `9f8b300`. Вход: [архитектор R2](../S5-c-b2b/evidence/architect-r2.md) §2–3,
[R3](../S5-c-b2b-api/evidence/spec-r3.md), принятая дельта 08.

## Цель

Закрыть серверную часть SEC-02 до UI: buyer ack сверяется с канонической
политикой, seller deliver — с отдельной seller-политикой; повтор не даёт
ложный `200`, история ack не перезаписывается. Gate остаётся off; legal OPEN;
политики — draft, не оферта.

## AC

- [ ] RED: чистые проверки политик и exact replay падают до реализации.
- [ ] `packages/shared`: `BUYER_TERMS_POLICY`/`SELLER_ACK_POLICY` (draft
      version/hash), strict wire seller deliver без `buyerTerms*`; contract
      test на литерал `manual_delivery_disabled` и новые коды при наличии.
- [ ] Buyer ack: запрос version/hash должен совпасть с buyer policy; тот же
      scope/version/hash/returnPolicy → 200 с исходным `acknowledgedAt`;
      legacy-строка с той же версией и другим hash → `409
      acknowledgment_required` без записи и без ложного 200; новая версия
      → новая строка, старые строки не меняются.
- [ ] Seller deliver: seller ack сверяется с seller policy; buyer ack ищется
      по серверной buyer policy для трёх scope; missing/stale → 409 до
      evidence/ack/storage; exact replay уже `delivered` — 200 no-op.
- [ ] Concurrency: два одновременных exact replay дают одно исходное время;
      конфликт версий не создаёт дубль/перезапись.
- [ ] T2: property/DB tests на политики/replay/no-op; threat model L4/L4c/L8
      и runbook обновлены; SLO-сигнал (код/роль) без PII; rollback: gate off.
- [ ] `pnpm verify` 0, strict 08/all, size ≤1200, миграций нет.

## Границы

Только `apps/api`, `packages/shared`, тесты, docs threat/runbook, tasks.md;
`apps/web/src/lib/terms.ts` — только re-export buyer-констант из shared,
без изменения UI/поведения. Без новых UI-экранов, флагов, реальных
документов/legal, миграций, Task 1 guard, track-only, archive 08.
#128 не источник кода. Флаги off, прод не трогать.

## Evidence

RED/GREEN по каждому AC, targeted DB/property, verify, review non-author.
