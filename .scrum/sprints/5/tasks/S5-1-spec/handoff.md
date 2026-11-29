# Handoff: S5-1 — 08-order-lifecycle spec

> **Context:** `status: ready-for-review` · `updated: 2026-11-29` ·
> `owner: Architect` · `sprint: 5` · `task: S5-1` ·
> `change: 08-order-lifecycle` ·
> links: [brief](brief.md) · [report](report.md) ·
> [proposal](../../../../../openspec/changes/08-order-lifecycle/proposal.md) ·
> [design](../../../../../openspec/changes/08-order-lifecycle/design.md) ·
> [spec](../../../../../openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md) ·
> [tasks](../../../../../openspec/changes/08-order-lifecycle/tasks.md)

## Состояние

- Ветка: `task/08-order-lifecycle`; база — `main` (brief `8cf7073`).
- PR: **#112** https://github.com/seshmonke/localhand/pull/112;
  spec-коммит **`2ae17dd`**, evidence-коммит — после этого handoff.
- Change: `openspec/changes/08-order-lifecycle/` — proposal, design,
  specs (`order-lifecycle`, `checkout-orders`), tasks, README.
- Код не менялся; `openspec/specs/`, state/board, sprint.md не
  трогались. Threat model обновлён разделом lifecycle.

## Что сделано

- State machine `paid → shipped → delivered`: seller ship только с
  треком/отправлением; buyer confirm; seller confirm только при
  carrier `delivered`/manual; backward/skip/client status — 409/400;
  `delivered` терминален.
- Аудит `order_status_events` + API history; роль/время/статусы,
  `actor_user_id` не наружу; order-lock общий с payments; replay 200
  no-op; unique event.
- Payments integration: `paid|shipped|delivered` — оплаченные,
  новый платёж 409 `order_already_paid`, поздний вебхук не меняет
  lifecycle.
- UI states, copy keys, a11y/typography, 401/404/409/429; CDEK
  `DELIVERED` не завершает заказ автоматически.
- Threat model L1–L12; rollback runbook/ADR — задачи реализатора.
- Evidence: validate strict valid, all 10/10, links 7/7, prettier
  clean, diff-check clean.

## Дальше (реализатор)

1. Прочитать `proposal.md`, `design.md`, `specs/order-lifecycle/spec.md`,
   `specs/checkout-orders/spec.md`, `tasks.md`, threat model L1–L12.
2. PR A: RED contract/state tests → migration `0007` → shared contracts
   (`OrderStatus`, `PAID_ORDER_STATUSES`, `isPaidOrderStatus`,
   timestamps, event DTO) → pure state machine → audit helper → аудит
   всех `status === "paid"` в payments/delivery/web → runbook/down SQL.
   Учесть: Drizzle применяет миграции одной транзакцией; не писать
   `shipped/delivered` как data/default в `0007`.
3. PR B: scoped authz → advisory lock `order:{id}` (тот же, что
   payments) → `FOR UPDATE` → guard → conditional update → event;
   routes ship/deliver/events; 400/401/404/409/429, no-store, rate
   limit; payment integration tests.
4. PR C: buyer/seller UI, history, actions, paid-or-later fallback в
   payment/delivery cards, copy review не-автора, axe 320/1440
   light/dark, typography gate.
5. PR D: property/concurrency/e2e, browser e2e, threat model evidence,
   ADR 0007, runbook, OpenSpec archive, preview smoke.
6. Не реализовывать cancel/refund/`cancelled` до решения владельца.
7. После merge — повторный `pnpm verify`; OpenSpec archive только
   после `verify-change`.

## Фокус review

- Нет ли пути `paid → delivered` или `shipped → paid`; нет ли
  client-supplied status.
- Один ли order-lock с payments; нет ли deadlock advisory/row.
- Не может ли чужой seller/buyer пройти authz; 404 без утечки.
- Не создаётся ли второе событие/`shippedAt` при replay.
- Не блокируется ли платёж после shipped/delivered.
- Не завершает ли CDEK webhook заказ автоматически.
- Нет ли PII/трека/тела в логах и истории; no-store на всех ответах.
- Не сломаны ли старые paid-заказы и payment/delivery UI.

## Блокеры

- Нет. Открытые вопросы владельцу — в report: cancel/refund,
  auto-delivered, seller-deliver guard, buyer confirm без carrier
  delivered, actor id, отсутствующий `docs/tasks/05-mvp-foundation.md`.
