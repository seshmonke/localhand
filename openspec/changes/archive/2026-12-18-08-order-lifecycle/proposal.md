# Proposal: order lifecycle (`paid → shipped → delivered`)

## Why

После оплаты заказ навсегда остаётся `paid`: продавец не фиксирует
отправку, покупатель не подтверждает получение, история переходов не
хранится. Без этого money-path не закрывает MVP, а статус заказа нельзя
использовать для поддержки и будущих выплат.

Tier: **T2** — критические переходы заказов, authz, аудит, деньги/PII в
связанных контурах. TDD, threat model, contract/property-тесты — до кода.

## What Changes

- Статусы заказа: `paid → shipped → delivered`; `shipped` ставит только
  продавец магазина: CDEK `in_transit`/`delivered` или manual
  `{trackNumber}`, совпадающий с `order_deliveries.track_number`.
  Evidence/ack — только на deliver; deliver без них 409. Покупатель
  подтверждает `delivered` только после CDEK `DELIVERED`; manual —
  seller-managed, завершает продавец после evidence/ack. `delivered`
  терминален для lifecycle 08; cancel/refund — отдельный change (не в
  #112); обратные и пропущенные переходы запрещены.
- Manual delivery: продавец — сторона/организатор, платформа не
  перевозчик/не сторона, деньги напрямую; seller terms не ниже закона,
  buyer/seller acknowledgments, dispute; без blanket disclaimer.
- Files gate `MANUAL_EVIDENCE_FILES_ENABLED=false`: receipt/photo не
  обещаются в UI/оферте. Track/handover от files gate не зависят;
  требования к новому manual deliver сохраняются. AV/quarantine — A2b.
- API: `POST /seller/orders/:id/ship` `{trackNumber}`,
  `POST /orders/:id/deliver`, `POST /seller/orders/:id/deliver`
  (evidence/ack), `POST /orders/:id/acknowledge`,
  `POST /seller/orders/:id/manual-evidence/upload-url`,
  `GET .../manual-evidence`, `GET .../events`.
- Аудит: `order_status_events` — кто/когда/из какого статуса; событие
  пишется в одной транзакции с переходом; повтор идемпотентен.
- Схема `0007`: значения enum `order_status`/`delivery_status`,
  `orders.shipped_at/delivered_at`, `order_status_events`,
  `order_manual_evidence`, `order_terms_acknowledgments`, DB-инварианты.
- UI: статусы, время, трек из существующей доставки, действия
  buyer/seller, история заказа, состояния 401/404/409/429, a11y.
- **BREAKING** для строгих потребителей `OrderStatus`: закрытый набор
  статусов расширяется, `OrderSummary` получает `shippedAt`/
  `deliveredAt`. Web и API деплоятся вместе; внешних клиентов в v1 нет.
- Интеграция: `paid|shipped|delivered` считаются оплаченными для
  платёжных гейтов; новый платёж после `paid` — 409
  `order_already_paid`. CDEK `DELIVERED` меняет только статус доставки,
  но не завершает заказ автоматически.

Отмена, возврат и refund в этот change не входят: владелец 30.11.2026
решил вынести full cancel/refund в отдельный change (не в #112); 08
остаётся lifecycle до `delivered`.

## Capabilities

### New Capabilities

- `order-lifecycle`: переходы `paid → shipped → delivered`, действия
  buyer/seller, authz 404, идемпотентность, аудит и чтение истории.

### Modified Capabilities

- `checkout-orders`: закрытый набор статусов заказа и время переходов в
  чтении заказов покупателя и продавца.
- `payments`: `paid` терминален для платежей, но не для заказа;
  `paid|shipped|delivered` закрыты для нового платежа, поздний вебхук не
  меняет lifecycle.
- `delivery`: manual status `seller_reported` до evidence; delivered
  только после evidence/ack; private S3/signed URL.

`delivery` расширяется только manual-статусом/evidence; CDEK-статусы и
трек остаются владением delivery.

## Impact

- `packages/shared`: `OrderStatus`, `OrderSummary`, события, helper
  «оплачен или позже».
- `apps/api`: миграция `0007`, lifecycle routes/service/state, события,
  общий order-lock с payments, правки платёжных гейтов, тесты.
- `apps/web`: badges, buyer/seller actions, history, paid-or-later
  fallback в платёжной и delivery-карточках, e2e/axe.
- `docs/quality/threat-model.md`: раздел lifecycle (IDOR, replay,
  status confusion, premature delivery, audit).
- Runbook откатa `order-lifecycle-rollback.md`, ADR 0008 — в задачах
  реализации, не в этом spec-PR.

## Non-goals

- Отмена/возврат/refund, `canceled`/`refunded`, споры, обратная
  логистика — отдельный change (не в #112).
- Автоматическое завершение заказа по вебхуку CDEK или созданию
  отправления.
- Новые перевозчики, новые внешние вызовы, выплаты продавцу.
- Цифровые товары, частичные доставки, несколько посылок на заказ.
- Публичные ссылки на заказ, чат, уведомления/SMS о статусе.
- Пагинация заказов — change `09` (cursor); фильтры/поиск — отдельный PBI после Sprint 5 (owner 02.12.2026).

## Success metric

Покупатель и продавец видят `paid → shipped → delivered`, трек и
историю; продавец не может отправить заказ без трека или чужой заказ;
покупатель не может подтвердить чужой заказ и не подтверждает
`delivered` до `DELIVERED` перевозчика; manual завершает продавец;
повтор и гонка не создают второе событие; обратный переход — 409;
PII/трек не в логах; `openspec validate 08-order-lifecycle --strict`
зелёный; после реализации — `pnpm verify`, API/DB и browser e2e зелёные.

## References

- `.scrum/sprints/5/tasks/S5-1-spec/brief.md`
- отдельная ветка (не в #112) — full cancel/refund;
  в #112 её нет
- `openspec/specs/checkout-orders/spec.md`,
  `openspec/specs/payments/spec.md`, `openspec/specs/delivery/spec.md`
- `docs/tasks/03-money-path.md` (S3-3), `docs/stack/adr/0003-orders.md`,
  `docs/quality/dod.md`, `docs/quality/threat-model.md`
