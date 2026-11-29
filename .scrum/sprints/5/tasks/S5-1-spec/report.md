# Report: S5-1 — 08-order-lifecycle spec

> **Context:** `status: ready-for-review` · `updated: 2026-11-29` ·
> `owner: Architect` · `sprint: 5` · `task: S5-1` ·
> `change: 08-order-lifecycle` ·
> links: [brief](brief.md) · [handoff](handoff.md) ·
> [proposal](../../../../../openspec/changes/08-order-lifecycle/proposal.md) ·
> [design](../../../../../openspec/changes/08-order-lifecycle/design.md) ·
> [spec](../../../../../openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md) ·
> [tasks](../../../../../openspec/changes/08-order-lifecycle/tasks.md) ·
> [threat model](../../../../../docs/quality/threat-model.md)

## Итог для координатора (≤ 10 строк)

- Статус: **ready-for-review**. OpenSpec change `08-order-lifecycle`
  создан; код не менялся, state/board не трогались.
- Capabilities: new `order-lifecycle`; modified `checkout-orders`
  (статусы/время). `payments`/`delivery` требования не меняются.
- Переходы: `paid → shipped` (seller + трек/отправление),
  `shipped → delivered` (buyer; seller — только carrier delivered или
  manual); backward/skip/client status — 409/400; `delivered`
  терминален.
- Аудит: `order_status_events` (кто/когда/из какого), API отдаёт только
  роль/время/статусы; order-lock общий с payments; replay — 200 no-op.
- CDEK `DELIVERED` меняет только доставку; заказ завершает buyer/seller,
  без автоматического пропуска.
- `openspec validate 08-order-lifecycle --strict` — **valid**;
  `openspec validate --all --strict` — **10/10**; links **7/7**;
  prettier — **clean**; `git diff --check` — **clean**.
- PR: **#112** https://github.com/seshmonke/localhand/pull/112;
  spec-коммит **`2ae17dd`**; branch head — последний коммит PR.
- Блокеров нет. Открытые вопросы: cancel/refund/`cancelled`, auto-
  delivered по CDEK, seller-deliver guard, actor id в истории, файл
  `docs/tasks/05-mvp-foundation.md` отсутствует в ветке.

## Что изменено

| Файл | Изменение |
|---|---|
| `openspec/changes/08-order-lifecycle/proposal.md` | why/what/non-goals, T2, capabilities, breaking-нота, метрика |
| `openspec/changes/08-order-lifecycle/design.md` | state machine, API/errors, authz, lock/idempotency, schema `0007`, delivery/payments integration, UI, SLO, rollback |
| `openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md` | 9 requirements, 31 scenarios: ship, buyer/seller deliver, forbidden transitions, replay, payment consistency, history, authz/PII, rate limit |
| `openspec/changes/08-order-lifecycle/specs/checkout-orders/spec.md` | статусы `new…delivered`, `shippedAt`/`deliveredAt`, старые заказы, payment badge |
| `openspec/changes/08-order-lifecycle/tasks.md` | A schema/contracts/events, B API, C UI, D tests/e2e; код-чеки не закрыты |
| `openspec/changes/08-order-lifecycle/README.md` | навигация по change |
| `docs/quality/threat-model.md` | раздел `08-order-lifecycle`: IDOR, replay, status confusion, premature delivery, payment/delivery race, audit/PII, план проверок |
| `.scrum/sprints/5/tasks/S5-1-spec/report.md` | этот отчёт |
| `.scrum/sprints/5/tasks/S5-1-spec/handoff.md` | handoff реализатору |

## AC и evidence

| AC brief | Проверка | Результат |
|---|---|---|
| Proposal: why/what/non-goals, capabilities, T2 | чтение `proposal.md` | pass: T2, new `order-lifecycle`, modified `checkout-orders`, non-goals cancel/refund |
| Design: статусы/переходы, события, идемпотентность, authz, откат, UI | чтение `design.md` | pass: state machine, events, order-lock, 404, rollback, UI states |
| Spec: requirements + scenarios (ship, deliver, cancel?, manual?, 404/409, replay) | `order-lifecycle/spec.md` | pass: 9 requirements/31 scenarios; cancel — non-goal/открытый вопрос, manual — seller deliver и legacy track |
| Tasks: A schema/contracts/events, B API, C UI, D tests/e2e; no code checked | `tasks.md` | pass: A–D, все код-чеки `[ ]`; 0.1–0.4 — spec/planning `[x]` |
| Threat model: новые переходы/угрозы (IDOR, replay, status confusion) | `docs/quality/threat-model.md` | pass: L1–L12 + план проверок; код не написан, статус «запланировано» |
| `openspec validate 08-order-lifecycle --strict`; links/prettier | CLI + link checker + prettier | pass: valid; 7/7 links; prettier clean; `git diff --check` clean |
| Код не меняется; spec пишет не реализатор; state/board не трогать | `git diff --stat` | pass: только OpenSpec/docs/.scrum task packet; кода нет |

## Решения

- **State machine:** только `paid → shipped → delivered`; `delivered`
  терминален. `paid → delivered`, `new/payment_pending → shipped`,
  `shipped → paid` и client-supplied status отклоняются. `paid`
  остаётся терминальным для платежей, но не для заказа.
- **Seller ship:** только свой магазин, только `paid`, только при
  наличии `providerOrderId`/`providerNumber` или `trackNumber` и
  delivery не `quoted/canceled/failed`. Legacy paid без snapshot —
  сначала manual PATCH, потом ship. Отдельного auto-ship нет:
  `created` CDEK ≠ передан перевозчику.
- **Delivered:** buyer — после `shipped` без дополнительных guard;
  seller — после `shipped` только если delivery `delivered` или
  manual. CDEK `DELIVERED` не завершает заказ автоматически: carrier
  status — evidence, не команда lifecycle. Buyer confirm остаётся
  авторитетным.
- **Идемпотентность:** без `Idempotency-Key`. Повтор целевого действия
  — 200 no-op; order-lock `order:{id}` тот же, что payments; advisory
  lock до row-lock; conditional update; unique
  `(order_id,to_status)`. Это защищает от replay и гонки buyer/seller.
- **События:** append-only `order_status_events`, `actor_user_id`
  хранится для аудита, наружу только `actorRole`; API
  `GET /orders/:id/events` и seller-аналог, ascending, без PII/трека.
- **Схема:** `0007` — enum `shipped|delivered`, `shipped_at`/
  `delivered_at`, checks, `order_actor_role`, `order_status_events`;
  backfill нет. В миграции нет data-записей новыми enum-значениями
  (PostgreSQL ограничение), check-констрейнты допустимы.
- **Payments:** `paid|shipped|delivered` — оплаченные для гейтов;
  новый платёж → 409 `order_already_paid`; поздний/повторный вебхук не
  меняет lifecycle. `payments`/`delivery` спеки не меняются.
- **UI:** badge заказа для shipped/delivered приоритетнее payment
  badge; seller ship disabled без трека; seller deliver disabled до
  carrier delivered/manual; buyer confirm с inline-подтверждением;
  history card; 401/404/409/429 и a11y/typography.
- **Rollback:** до первых переходов — revert; после — export events,
  reset `shipped/delivered` → `paid` по runbook с backup/owner, затем
  предыдущий SHA; enum-значения остаются. Обычный код назад статусы не
  переписывает.
- **Rate limit:** 30/min seller, 10/min buyer; ключ `user.id`.

## Проверки

- `openspec validate 08-order-lifecycle --strict` — exit 0:
  `Change '08-order-lifecycle' is valid`.
- `pnpm openspec:validate` — exit 0: `10 passed, 0 failed`.
- Link check (7 файлов, относительные ссылки) — exit 0:
  `7 relative links exist`.
- `prettier --check` для OpenSpec-файлов (через пустой ignore-path,
  потому что проектный `.prettierignore` исключает `openspec`) — exit
  0: `All matched files use Prettier code style`.
- `git diff --check` — exit 0, вывода нет.
- `pnpm check:public` — exit 0: 1085 tracked files, no secrets/PII
  patterns found.
- Код/тесты не запускались: в change нет кода. `pnpm verify` — задача
  реализатора после PR A–D.

## Замечания и границы

- Brief ссылается на `docs/tasks/05-mvp-foundation.md`; файла в ветке
  нет. Контекст взят из `docs/tasks/03-money-path.md` (S3-3),
  `docs/tasks/INDEX.md`, `docs/stack/adr/0003-orders.md`.
- `docs/tasks/03-money-path.md` S3-3 планировал `cancelled` для
  неоплаченного и delta `payments`. Этот change сознательно не вводит
  `cancelled`/refund: brief и AGENTS требуют решения владельца. Delta
  `payments` не нужна: платёжные требования не меняются, post-paid
  гейт описан в `order-lifecycle`.
- `OrderStatus` расширяется: это **BREAKING** для строгих потребителей
  enum; внешних клиентов в v1 нет, web/API деплоятся вместе.
- Старые `paid` заказы не backfill-ятся; история пустая, ship доступен
  после ручного трека.
- CDEK delivered раньше seller ship оставляет заказ `paid`; UI просит
  продавца отметить отправку, автоматического skip нет.
- Rate limit in-memory, один API-процесс; распределённый — P3.
- Threat model — план, не доказательство: код и тесты появятся в PR
  A–D; после реализации ссылки на тесты обязательны.

## Открытые вопросы (owner)

1. **Cancel/refund/`cancelled`** — вне скоупа. Нужен ли `cancelled` для
   неоплаченного, кто и как возвращает деньги за paid/shipped, что с
   обратной логистикой CDEK? До решения — 409/ручной разбор,
   отдельный change.
2. **Auto-`delivered` по CDEK `DELIVERED`** — текущее решение: нет,
   только buyer/seller confirm. Подтвердить, что заказ может ждать
   подтверждения, а не завершаться вебхуком.
3. **Seller deliver guard** — текущее решение: CDEK только после
   delivery `delivered`; manual — сразу после shipped. Подтвердить
   правило для manual и спорных случаев.
4. **Buyer confirm без carrier delivered** — текущее решение:
   покупатель может подтвердить после shipped, даже если CDEK ещё
   `in_transit` (получил лично/курьером). Подтвердить.
5. **`delivered` терминален** — возвраты/споры/претензии потребуют
   нового статуса или отдельного журнала; в этом change нет.
6. **Actor id в истории** — API отдаёт только роль; `actor_user_id`
   остаётся в БД. Нужен ли он продавцу/покупателю для спора?
7. **`docs/tasks/05-mvp-foundation.md`** — файл из brief отсутствует;
   подтвердить, что S3-3/INDEX — достаточный источник, или добавить
   план Sprint 5 отдельным docs-PR.
