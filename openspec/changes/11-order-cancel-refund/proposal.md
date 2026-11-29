# Proposal: order cancel, return and refund

## Why

В MVP нет отмены и возврата денег: покупатель может оплатить заказ,
который продавец не отправит, а вернуть деньги можно только вручную в
кабинете ЮKassa. Владелец 30.11.2026 решил закрыть full cancel/refund в
MVP: автоматизировать максимум, но автоматически отменять только там,
где это безопасно (например, товар ещё не передан в доставку).

Tier: **T2** — деньги, внешние провайдеры (ЮKassa refunds, CDEK
return/refusal), критические переходы заказа, authz, PII. TDD, threat
model, contract/property-тесты — до кода.

Change `11` идёт **после** `08-order-lifecycle`: расширяет его статусы и
`order_status_events`, поэтому `08` должен быть заархивирован первым.
Код в этот spec-PR не входит.

## What Changes

- Статусы заказа: `canceled` (деньги не списаны), `refund_pending`
  (деньги списаны, полный возврат не завершён), `refunded` (полный
  возврат выполнен). `canceled` терминален; `refund_pending → refunded`
  — единственный выход; `refunded` терминален.
- Дело отмены/возврата: `order_cases` + `order_case_events`; buyer/seller
  запросы, auto/manual решение, возврат товара, ручной разбор.
- Автоматизация: safe auto для `new` без платежа, `paid` без передачи в
  доставку, CDEK `created` без движения при успешном удалении; всё, где
  товар уже в пути/передан/доставлен или платёж неопределён, — manual.
- ЮKassa refunds (sandbox): полный возврат суммы платежа,
  `Idempotency-Key`, один активный refund, `pending|succeeded|canceled`
  - локальные `failed|manual_review`; вебхук/опрос, retry, ручной
    разбор.
- CDEK: удаление отправления до движения, отказ/возврат в пути,
  клиентский возврат после `DELIVERED`; статусы доставки `returning` и
  `returned`; manual-доставка — возврат подтверждает продавец.
- API: buyer cancel/return request, seller cancel/decision/received,
  чтение дела/истории; публичной ручки «сделать refund» нет.
- UI: отмена/возврат, причина, статус дела/денег, трек возврата,
  401/404/409, a11y; без ложных обещаний срока возврата.
- Аудит: кто/когда/что решил, статусы заказа/дела/refund; PII/трек не
  в логах и не в публичных событиях.
- SLA/таймеры: auto-cancel `new`, reconcile платежа/refund, ожидание
  возврата, manual review; числовые SLA — owner-решения.
- Rollback/runbook: `order-cancel-refund-rollback.md`,
  `order-refund-manual-review.md`, ADR 0008 — задачи реализации.

## Capabilities

### New Capabilities

- `order-cancel-refund`: отмена/возврат заказа, дело, auto/manual
  матрица, refund trigger, race с оплатой, аудит, authz, SLA.

### Modified Capabilities

- `checkout-orders`: статусы `canceled|refund_pending|refunded`, время
  отмены/возврата в чтении заказов.
- `payments`: полный возврат платежа через ЮKassa, refund statuses,
  вебхук/reconcile/retry, ручной разбор.
- `delivery`: отмена отправления, отказ, клиентский возврат, статусы
  `returning|returned`, manual-возврат.

`order-lifecycle` не меняет требований: `11` добавляет новые переходы и
события отдельной capability; реализация расширяет таблицу/события `08`
миграцией и зависимостью.

## Impact

- `packages/shared`: `OrderStatus`, `OrderSummary`, `OrderCase`,
  `Refund`, case/refund events, причины, статусы, ошибки.
- `apps/api`: миграции после `0007`, case/refund service, YooKassa
  refund adapter, CDEK cancel/refusal/clientReturn, webhook/reconcile,
  order-lock, authz, rate limit, тесты.
- `apps/web`: buyer/seller cancel/return UI, case/refund cards, status
  labels, 409/404/401, e2e/axe.
- `docs/quality/threat-model.md`: раздел `11` (IDOR, replay, refund
  abuse, status confusion, PII).
- Docs: ADR 0008, runbooks refund manual review/rollback, обновление
  `docs/stack/integrations/yookassa.md` (scopes refunds) и `cdek.md`
  (refusal/clientReturn).

## Non-goals

- Partial refunds и возврат части позиций — full-only в MVP; owner-
  решение о partial.
- Цифровые товары — S6/owner; здесь физическая доставка.
- Chargebacks/споры с банком, 54-ФЗ/ККТ, юридические претензии.
- Деньги на счёте платформы, эскроу, выплаты продавцу.
- Новые перевозчики, Ozon, door delivery.
- Платформенный admin-UI: manual review — ops-runbook/SQL, seller UI
  только для своего магазина.
- Автоматический возврат при lost/damaged без claim/ops-решения.
- Автоматическое решение, кто платит обратную логистику, и срок
  возврата денег — owner-решения.
- Свободный текст причины от покупателя (PII); только enum-причины.
- SMS/email-уведомления; в MVP — in-app статусы.

## Success metric

Покупатель отменяет безопасный заказ и получает полный refund в
sandbox; продавец видит дело и решает return; CDEK delete/refusal/
clientReturn и manual return доводят заказ до `refunded`; небезопасные
случаи уходят в manual, а не в auto; дубль/гонка не создают второй
refund; PII/трек не в логах; `openspec validate --all --strict` зелёный;
после реализации — `pnpm verify`, API/DB e2e с fake YooKassa/CDEK и
browser e2e.

## References

- Owner decision 30.11.2026 (этот brief/PR).
- `openspec/changes/08-order-lifecycle/`,
  `openspec/specs/checkout-orders/spec.md`,
  `openspec/specs/payments/spec.md`, `openspec/specs/delivery/spec.md`.
- `docs/stack/integrations/yookassa.md`,
  `docs/stack/integrations/cdek.md`,
  `docs/stack/runbooks/payments-manual-review.md`,
  `docs/stack/adr/0004-payments.md`, `docs/stack/adr/0005-delivery.md`.
- `docs/quality/dod.md`, `docs/quality/threat-model.md`.
