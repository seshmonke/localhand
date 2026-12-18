# Proposal: order cancel, return and refund

> **Status: active** · `change: 11-order-cancel-refund` ·
> links: [README](README.md) · [design](design.md) ·
> [tasks](tasks.md) · [spec](specs/order-cancel-refund/spec.md).

## Why

В MVP нет отмены и возврата денег: покупатель может оплатить заказ,
который продавец не отправит, а вернуть деньги можно только вручную в
кабинете ЮKassa. Владелец 30.11.2026 решил закрыть cancel/refund в MVP:
физические и цифровые товары, partial refunds, SLA 48/72 ч,
after-delivered 7 дней (14 — seller option), правила обратной логистики.
Research: `.scrum/reviews/113-cancel-refund-research.md`,
`.scrum/reviews/114-manual-delivery-research.md`; это не
юридическая консультация. Решение владельца 18.12.2026: документы и
матрица считаются актуальными и owner-approved; формальный legal review —
backlog/изолированная сессия до live/public (подтверждение юриста не
заявляется).

Tier: **T2** — деньги, внешние провайдеры (ЮKassa refunds, CDEK
return/refusal), критические переходы заказа, authz, PII. TDD, threat
model, contract/property-тесты — до кода.

Change `11` идёт **после** `08-order-lifecycle` (архивирован 18.12.2026): расширяет его статусы и
`order_status_events`.
Код в этот spec-PR не входит.

## What Changes

- Статусы заказа: `canceled` (деньги не списаны), `refund_pending`
  (деньги списаны, полный возврат не завершён), `refunded` (полный
  возврат выполнен). Partial refund не меняет статус на `refunded`;
  `refunded` — только когда сумма всех refunds = captured amount.
- Дело отмены/возврата: `order_cases` + `order_case_events`; buyer/seller
  запросы, auto/manual решение, возврат товара, ручной разбор.
- SLA: физический товар — обещание 48 ч, жёсткая авто-отмена 72 ч с
  оплаты, напоминания 24/48/66 ч; 24 ч — opt-in продавца, 7 дней —
  preorder/кастом с согласием. Digital — доступ сразу; авто-возврат
  при невыдаче 1 ч (авто) / 24 ч (ручная выдача).
- ЮKassa refunds (sandbox): full и partial/compensation, ledger/line
  items, `Idempotency-Key`, один активный refund, retry/reconcile;
  refund-инструкция T+0, провайдер 3–10 раб. дней, юр. потолок 10 дней.
  Local Hand не держит деньги: refund со счёта продавца через API по
  токену или кабинет ЮKassa; недостаток средств/ошибка → pending/manual,
  не «удержали».
- Partial: line-item + quantity; сумма ≤ captured; компенсация без
  возврата ≤30% и ≤1000 ₽; 54-ФЗ чек на фактическую сумму.
- Digital: 7 дней на надлежащий цифровой продукт, подписка pro-rata,
  дефекты 2 года, доступ/лицензия отзываются; «невозвратный» label
  запрещён; ПП №55 заменён ПП №657 (owner-approved 18.12.2026; формальный legal review — backlog до live/public).
- Reverse: вина продавца/брак — продавец; передумал — покупатель
  (товар + первоначальная доставка минус фактическая обратная);
  low-value ≤500 ₽ — «возврат без возврата».
- After delivered: default 7 дней, 14 — seller option, 30 не даём;
  условия товарного вида, памятка о возврате (иначе 3 месяца).
- CDEK: удаление отправления до движения, отказ/возврат в пути,
  клиентский возврат после `DELIVERED`; статусы доставки `returning` и
  `returned`.
- Manual delivery: seller-managed, платформа не перевозчик/не сторона,
  деньги напрямую, seller terms не ниже 7d/3mo/10d, buyer/seller ack,
  track+evidence, reverse cause-based, dispute; safe wording/legal
  package, no blanket disclaimer.
- API: buyer cancel/return request, seller cancel/decision/received,
  чтение дела/истории; публичной ручки «сделать refund» нет.
- UI: отмена/возврат, причина, статус дела/денег, трек/стоимость
  возврата, partial badge, 401/404/409, a11y; без ложных обещаний срока.
- Аудит: кто/когда/что решил, статусы заказа/дела/refund; PII/трек не
  в логах и не в публичных событиях.
- Rollback/runbook: `order-cancel-refund-rollback.md`,
  `order-refund-manual-review.md`, ADR 0009 — задачи реализации.

## Capabilities

### New Capabilities

- `order-cancel-refund`: отмена/возврат заказа, дело, auto/manual
  матрица, refund trigger, race с оплатой, аудит, authz, SLA.

### Modified Capabilities

- `checkout-orders`: статусы `canceled|refund_pending|refunded`, время
  отмены/возврата, partial refund summary в чтении заказов.
- `payments`: full/partial/compensation refunds через ЮKassa, ledger/
  line items, refund statuses, вебхук/reconcile/retry, ручной разбор.
- `delivery`: отмена отправления, отказ, клиентский возврат, статусы
  `returning|returned`, manual-возврат, стоимость/плательщик обратной
  логистики.

`order-lifecycle` не меняет требований: `11` добавляет новые переходы и
события отдельной capability; реализация расширяет таблицу/события `08`
миграцией и зависимостью.

## Impact

- `packages/shared`: `OrderStatus`, `OrderSummary`, `OrderCase`,
  `Refund`, refund line items/compensation, return cost, digital kind/
  access, case/refund events, причины, статусы, ошибки.
- `apps/api`: миграции после `0007`, case/refund ledger, YooKassa
  full/partial refund adapter, CDEK cancel/refusal/clientReturn,
  webhook/reconcile, timers/reminders, order-lock, authz, rate limit,
  tests.
- `apps/api`/catalog: `order_items.kind` (`physical|digital|subscription`)
  snapshot и digital access/revoke; product kind — dependency TBD.
- `apps/web`: buyer/seller cancel/return UI, case/refund cards, status
  labels, 409/404/401, e2e/axe.
- `docs/quality/threat-model.md`: раздел `11` (IDOR, replay, refund
  abuse, status confusion, PII).
- Docs: ADR 0009 (план; 0008 — lifecycle 08), runbooks refund manual review/rollback, обновление
  `docs/stack/integrations/yookassa.md` (scopes refunds) и `cdek.md`
  (refusal/clientReturn).

## Non-goals

- Chargebacks/споры с банком, 54-ФЗ/ККТ автоматизация, налоговые
  регистры, юридические претензии — вне change; формальный legal review —
  backlog/изолированная сессия до live/public.
- Деньги на счёте платформы, эскроу, автоматические выплаты продавцу;
  платформа не держит средства и не может удерживать payout. Refund —
  со счёта продавца, не из средств платформы.
- Новые перевозчики, Ozon, door delivery.
- Платформенный admin-UI: manual review — ops-runbook/SQL, seller UI
  только для своего магазина.
- Автоматический возврат при lost/damaged без claim/ops-решения.
- SMS/email-уведомления; в MVP — in-app статусы/напоминания.
- Свободный текст причины от покупателя (PII); только enum-причины.
- Перепродажа чужих ключей/подписок; digital — только собственные
  товары продавца, лицензионный текст отдельно.
- Юридическая гарантия, что матрица digital/after-delivered/partial
  финальна: research 113/114 — не юрконсультация; owner-approved
  18.12.2026; формальный legal review — backlog до live/public.

## Success metric

Покупатель отменяет безопасный заказ и получает full/partial refund в
sandbox; SLA 48/72 и напоминания работают; цифровой доступ отзывается,
подписка считается pro-rata; продавец видит дело, стоимость возврата и
решает return; after-delivered 7/14 по правилам; CDEK delete/refusal/
clientReturn и manual return доводят заказ до `refunded`/partial ledger;
небезопасные случаи — manual; дубль/гонка не создают второй refund;
PII/трек не в логах; `openspec validate --all --strict` зелёный; после
реализации — `pnpm verify`, API/DB e2e с fake YooKassa/CDEK, browser
e2e; формальный legal review — backlog/изолированная сессия до live/public.

## References

- Owner decision 30.11.2026 + `.scrum/reviews/113-cancel-refund-research.md`,
  `.scrum/reviews/114-manual-delivery-research.md`
  (research, не юрконсультация; owner-approved 18.12.2026; формальный
  legal review — backlog/изолированная сессия до live/public).
- `openspec/changes/archive/2026-12-18-08-order-lifecycle/`,
  `openspec/specs/checkout-orders/spec.md`,
  `openspec/specs/payments/spec.md`, `openspec/specs/delivery/spec.md`.
- `docs/stack/integrations/yookassa.md`,
  `docs/stack/integrations/cdek.md`,
  `docs/stack/runbooks/payments-manual-review.md`,
  `docs/stack/adr/0004-payments.md`, `docs/stack/adr/0005-delivery.md`.
- `docs/quality/dod.md`, `docs/quality/threat-model.md`.
