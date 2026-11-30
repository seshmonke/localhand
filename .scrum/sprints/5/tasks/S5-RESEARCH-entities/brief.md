# Brief: S5-RESEARCH-entities — council on entity lifecycles

> **Context:** `status: ready-for-council` · `updated: 2026-11-30` ·
> `owner: SM + PO` · `sprint: 5 (post-close)` · `task: S5-RESEARCH-entities` ·
> `change: no spec change` — поведение не меняется; это research и
> agenda для консилиума ·
> links: [research](research.md) · [backlog](../../../../../docs/tasks/backlog.md) ·
> [product](../../../../../docs/concept/product.md) · [08 design](../../../../../openspec/changes/08-order-lifecycle/design.md)

## Objective

После закрытия Sprint 5 провести консилиум всех ролей по жизненным циклам
сущностей и модели товара/варианта. Вход — research по завершению заказа и
условиям продавца; выход — решения, ADR, OpenSpec changes и PBI.

## Повестка

1. **Карта жизненных циклов**: product, variant/SKU, order, order line,
   buyer, seller, shop, payment, delivery, return, evidence/ack. Для
   каждой — состояния, переходы, акторы, терминальность, удаление/
   анонимизация.
2. **Товар и вариант**: product vs variant vs SKU; размеры/цвета/опции;
   цена/остаток на варианте; медиа; архивирование; лимиты.
3. **Товар → заказ**: variant identity, snapshot позиции (название,
   вариант, цена, изображение), stock reservation, oversell, удаление
   товара при активных заказах, возврат на вариант.
4. **Завершение заказа**: обязательна ли buyer confirm; auto-complete по
   CDEK `DELIVERED` + окно 14 дней + «Проблема с заказом»; CDEK
   `status_reason_code`/partial/lost; деньги напрямую продавцу.
5. **Условия продавца**: два слоя (B2B-договор с платформой + B2C-оферта
   продавца), фиксированный законный baseline + ограниченные опции
   «лучше закона»; версия/hash/acceptance/re-ack; platform не сторона
   купли-продажи; сторона договора перевозки/CDEK-claim — OPEN.
6. **UI/оферта**: роль платформы, доставка, ПДн, возврат, evidence,
   safe wording; legal OPEN.
7. **Миграции/совместимость**: существующие товары/заказы, snapshot,
   backfill, feature flags.

## Выходы

- Протокол консилиума с решениями и dissent.
- ADR: product/variant model; order completion; seller terms (следующие
  свободные номера; 0008 — order lifecycle).
- OpenSpec changes по capability (product-management, cart, checkout,
  orders, delivery, payments) — по одному на волну.
- PBI-нарезка + миграционный план; код после ADR/OpenSpec и review.
- Research: `research.md` (источники, варианты, риски, 15 вопросов
  юристу).

## Границы

- Sprint 5 C-B1/C-B2/D не расширяем этим.
- Юридические формулировки — lawyer/owner; research не юрконсультация.
- Не менять `openspec/specs/` до archive/новых changes.
