# Security/a11y review — PR #126 (08 C-B2a seller ship), повторное ревью

> **Context:** `status: approved` · `updated: 2026-12-01` ·
> `reviewer: scrum-security-reviewer` (independent, не автор) ·
> `sprint: 5` · `task: S5-c-b2a` · `change: 08-order-lifecycle` ·
> `tier: T1 UI (change T2)` · `PR: #126` ·
> `head: task/S5-c-b2a-seller-ship @ f386ac9` · `base: main @ e5c0816` ·
> `prior review: bd314a1 (REQUEST_CHANGES, P2-1)` ·
> links: [brief](../sprints/5/tasks/S5-c-b2a/brief.md) ·
> [report](../sprints/5/tasks/S5-c-b2a/report.md) ·
> [handoff](../sprints/5/tasks/S5-c-b2a/handoff.md) ·
> [copy review](../sprints/5/tasks/S5-c-b2a/evidence/copy-review.md) ·
> [evidence](../sprints/5/tasks/S5-c-b2a/evidence/) ·
> [spec](../../openspec/specs/order-lifecycle/spec.md) ·
> [design](../../openspec/changes/archive/2026-12-18-08-order-lifecycle/design.md) ·
> [threat model](../../docs/quality/threat-model.md) ·
> [DoD](../../docs/quality/dod.md)

## Решение (head `f386ac9`): APPROVE

**P0 — 0, P1 — 0, P2 — 0.** P3 — 7, не блокируют мерж.
P2-1 прошлого ревью закрыт: blocked ship больше не имеет native
`disabled`, остаются `aria-disabled` + guard + доступный hint;
keyboard/focus/Enter-тест есть. Polling-тест восстановлен.
Активных security-уязвимостей нет; эскалация оркестратору по
P0/P1 не требуется.

**Условие:** P3 — follow-up; визуальный disabled-state и no-track
manual edge стоит закрыть до D4/UX-полировки, но это не блокер
security/a11y-гейта.

---

## Что изменилось после bd314a1

| Пункт | Статус | Доказательство |
|---|---|---|
| P2-1: blocked ship вне tab-порядка | **закрыт** | `disabled={shipMutation.isPending}` только на pending; когда `!canShip` — `aria-disabled="true"`, `aria-describedby`, guard `if (!canShip || pending) return` (`AdminDeliveryCard.tsx:476-490`). Keyboard-тест: focus + accessibledescription + Enter без POST (`AdminDeliveryCard.test.tsx:929-944`). |
| P3-3: polling-тест удалён | **закрыт** | Тест `does not poll a %s delivery` для quoted/delivered/manual/canceled/failed восстановлен (`AdminDeliveryCard.test.tsx:1052-1072`). |
| Manual без сохранённого трека | **изменено** | Секция показывается: `manualVisible` (`:260-262`), кнопка blocked с hint; тест `:879-892`. |
| CDEK `delivered` | **закрыт** | `cdekReady` включает delivered; `it.each(["in_transit","delivered"])` (`:970-990`). |
| `order_not_paid` 409 | **закрыт** | Матрица ошибок `:1027-1032`; текст `admin.ship.error.notPaid`. |
| Ложный not-paid hint на shipped/delivered | **закрыт** | Условие только `new/payment_pending` (`AdminDeliveryCard.tsx:505-507`), тест `:992-1004`. |
| Counts/evidence | **закрыт** | `size.txt` 641/7; `verify.txt` tracked 1242, i18n 716 keys; report/handoff обновлены. |

## Подтверждено (с доказательством)

### 1. Authz/IDOR и 401/404

- Новых API-ручек PR не добавляет; UI использует уже смёрженные
  `POST /seller/orders/:id/ship` и `GET /seller/orders/:id/events`.
  Обе ручки: `sessionGuard`, seller-scope, `no-store`, body limit
  16 KiB; ship — rate 30/мин, events — 60/мин по `user.id`
  (`apps/api/src/orders/order-lifecycle.route.ts:112-119,136-158,307-323`).
- Seller-scope через `orders -> shops -> sellers.user_id`; чужой и
  несуществующий id → `404 not_found` без 403 и без утечки
  существования; scoped-read до advisory lock
  (`order-lifecycle.service.ts:286-312`; events — `:485-514`).
- API-тесты: 401/404 на всех lifecycle-ручках, чужой seller → 404
  (`order-lifecycle.route.db.test.ts:288-330`), 404 до lock
  (`:331-360`), replay/manual/CDEK (`:333-500`).
- UI берёт id только из server-scoped `GET /seller/orders/:id`; ввода
  id пользователем нет. Невалидный `:id` → not-found до запроса
  (`AdminOrderPage.tsx:30-76`); чужой заказ → 404-экран
  (`AdminOrdersPage.test.tsx:648-663`). Новый
  `fetchSellerOrderEvents(order.id)` — только после успешного
  seller-scoped заказа и только на `shipped`
  (`AdminDeliveryCard.tsx:500-503`).
- 401: `SessionExpiredState` очищает seller/buyer-кэши
  (`SessionExpiredState.tsx:20-29`); 404 ship-мутации показывается
  friendly-текстом, не кодом и не id.
- PII: история отдаёт только `fromStatus/toStatus/actorRole/
  occurredAt` — без `actorUserId`, телефона, адреса и трека
  (`packages/shared/src/contracts/order.ts:68-93`;
  `order-lifecycle.service.ts:494-513`). Трек видит только продавец
  своего заказа (легитимно, как и snapshot доставки).

### 2. State machine, replay/409/429, обход

- UI ship-блок: только `paid`, manual — `manualVisible` (не
  canceled/failed) + `manualReady` для canShip; CDEK —
  `created/in_transit/delivered`; `quoted/canceled/failed` CDEK
  скрыты (`AdminDeliveryCard.tsx:259-279`). CDEK без handoff —
  blocked с hint; body для CDEK не отправляется
  (`shipSellerOrder`, `lib/api.ts:327-333`).
- Сервер не доверяет UI: `decideShip` разрешает только `paid→shipped`,
  manual только при `provider=manual` + сохранённом треке + точном
  совпадении body; CDEK body → `400 invalid_request`, `created` →
  `409 delivery_not_in_transit`; `shipped` → replay 200 без второго
  события; `delivered`/неоплаченный → 409
  (`order-lifecycle.state.ts:78-119`; `order-lifecycle.service.ts:220-285`).
- Replay/дубли: order advisory lock + conditional `WHERE status='paid'`
  + unique event; два ship → одно событие и один `shippedAt`
  (`order-lifecycle.route.db.test.ts:386-407`).
- UI 400/409/429: `track_mismatch`, `shipment_required`,
  `order_not_paid`, `delivery_not_in_transit`, `invalid_order_transition`,
  401/404/429 маппятся; 409/429 инвалидируют order/events/delivery
  (`AdminDeliveryCard.tsx:78-103,347-377`); тесты
  `AdminDeliveryCard.test.tsx:1006-1051`.
- Blocked-кнопка focusable; Enter/Space вызывает onClick, guard
  `:480` не отправляет POST; keyboard-тест `:929-944`. Native
  `disabled` остался только на pending (`:485`), это не блокирует
  доступ к hint в обычном blocked-состоянии.
- `manualVisible` не исключает `quoted` явно; нормальный API
  (`saveManualTrack`) ставит `status=manual`, поэтому
  `manual+quoted+track` не создаётся. Сервер для manual тоже
  проверяет только canceled/failed. Defense-in-depth — P3-4, не обход.
- `fake` provider: UI ship только `provider=cdek`
  (`AdminDeliveryCard.tsx:263-270`), сервер трактует не-manual
  provider как CDEK (`order-lifecycle.state.ts:97-118`), а
  `DELIVERY_PROVIDER=fake` — test/preview-контур (`env.ts:266-286`).
  В preview ship-UI для fake нет — P3-4, не security.

### 3. PII/секреты/логи, XSS, supply chain, prompt injection

- Новых логов в web-коде нет; `console.*` в диффе отсутствует.
  API логирует только `order_id/status/role/code`, без трека/тела
  (`order-lifecycle.route.ts:120-134`).
- Секретов/PII в коде/evidence нет; тестовые данные вымышленные
  (`вымышленный телефон`, `RA123456789RU`); `check:public` — 0.
- XSS: `dangerouslySetInnerHTML`/`innerHTML`/`eval` в диффе нет;
  React экранирует track/carrier/status; `<time dateTime>` — валидный
  ISO из контракта; новых `target=_blank`/ссылок нет.
- Зависимостей не добавлено; `pnpm audit --prod` — 0 known.
- Prompt injection: LLM-функций в PR нет — N/A.

### 4. A11y

- P2-1 закрыт: blocked ship не native `disabled`, focusable,
  `aria-disabled` + `aria-describedby` + видимый hint; keyboard-тест
  focus/Enter (`AdminDeliveryCard.test.tsx:929-944`). Native disabled
  только на pending.
- Label/hint: `FormField` даёт `label htmlFor` + hint id, input
  получает `aria-describedby` (`FormField.tsx:18-44`;
  `AdminDeliveryCard.tsx:446-468`).
- Семантика: `section aria-labelledby`, `h3`, `<ol>/<time>`,
  `aria-live=polite` на loading/error/empty/list/success
  (`:108-163,495-499`).
- Контраст: `text-ink/70` на paper — выше AA; disabled-текст
  освобождён от 1.4.3. Axe evidence: paid/shipped 320/1440
  light/dark — 0 serious/critical (`evidence/axe-lifecycle.txt`).
- Остаются P3: визуальный disabled-state, focus после успеха,
  axe-покрытие blocked/error, no-track manual input, field error
  association — ниже.

## P3 (не блокируют)

### P3-1. Blocked ship визуально выглядит активной кнопкой

**Доказательство:** `Button` variant стилизует только native
disabled: `disabled:pointer-events-none disabled:opacity-50`
(`packages/ui/src/button.tsx:12`). Когда `!canShip`, native `disabled`
больше нет (`AdminDeliveryCard.tsx:485`), а `aria-disabled` не имеет
CSS-стиля; кнопка остаётся непрозрачной, с hover translate/shadow и
выглядит доступной. Семантика для AT корректна, hint видим, но
sighted-пользователь получает ложный affordance; клик молча
игнорируется guard-ом.
**Действие:** добавить `aria-disabled:opacity-50`/`aria-disabled:
pointer-events-none` в `Button` variants или conditional class для
`!canShip` (focus сохранить); keyboard/visual-проверка. P3.

### P3-2. Focus/анонс после успешного ship

**Доказательство:** успех обновляет order cache
(`AdminDeliveryCard.tsx:349-355`), родитель рендерит `shipped`,
`showShip` false (`:277-278`), секция с кнопкой размонтируется
(`:443-493`). Фокус был на кнопке → уходит на `<body>`.
Page-тест подтверждает исчезновение региона, но фокус не проверяет
(`AdminOrdersPage.test.tsx:631-641`). `shipNotice` — `<output
aria-live>` монтируется вместе с текстом (`:495-499`); часть SR его
не анонсирует. Report «focus остаётся в форме» по-прежнему не
подтверждён.
**Действие:** фокус на success-notice/history heading
(`tabIndex={-1}`) или постоянный `Announcer`; keyboard-тест.
Прецедент — C-B1 P3-2/P3-3 (#124). P3.

### P3-3. Axe не сканирует blocked/hint и error-состояния

**Доказательство:** `scanAdminOrderState` в paid-состоянии сканирует
**включённую** кнопку после сохранённого manual-трека
(`apps/web/e2e/a11y.spec.ts:202-240,265-294`); CDEK `created`,
пустой track и 400/409/429 не сканируются; `axe-lifecycle.txt` —
1 passed. P2-1 keyboard покрыт jsdom, но не axe.
**Действие:** добавить scan blocked+hint и error на 320/1440
light/dark либо зафиксировать gap у owner QA D4. P3.

### P3-4. No-track manual input — ложный путь; fake/quoted gating

**Доказательство:** при manual `trackNumber=null` секция показывается,
input рендерится (`AdminDeliveryCard.tsx:446-468`), но
`manualReady=false` (`:260-276`), поэтому ввод текста **не**
включает canShip; сервер тоже требует сохранённый
`order_deliveries.track_number`, body не authoritative
(`order-lifecycle.state.ts:97-104`). Hint «Введите трек…» в этом
состоянии вводит в заблуждение; сохранить трек можно только через
manual PATCH, а форма manual при `status=manual` скрыта. Состояние
`manual+null` нормальным API не создаётся (P3 edge; если появится в
проде — поднять до P2).
Дополнительно: UI ship только `provider=cdek`, fake в preview не
показывается, а `manualVisible` не исключает `quoted` (см. §2).
**Действие:** в no-track manual делать input read-only/hidden и
указывать на manual-track форму (или не показывать ship-блок), либо
разрешить сохранение; добавить тест ввода. Для fake — решить
mapping/ограничение; для quoted — `status !== "quoted"`. P3.

### P3-5. Process: `.scrum` trace и формулировки report

**Доказательство:** ветка меняет `.scrum/state|board|sprint|events`
(SM trace), хотя brief запрещает state/board; report это признаёт
внешним SM-коммитом. Counts исправлены (1242 tracked, 716 i18n),
но report всё ещё говорит «focus остаётся в форме» (см. P3-2).
**Действие:** SM закрепляет trace за собой; формулировку focus
исправить. Не security. P3.

### P3-6. Track-mismatch ошибка не связана с полем

**Доказательство:** `shipErrorMessage` возвращает
`admin.ship.error.trackMismatch` (`AdminDeliveryCard.tsx:78-103`),
но input ship-трека имеет `aria-describedby` только hint (`:466`),
без `aria-invalid` и id ошибки; ошибка — общий `FormError` ниже
кнопки (`:491`). SR услышит alert, но при возврате к полю не получит
ошибку; WCAG 3.3.1/3.3.3 — текст есть, связь с полем отсутствует.
**Действие:** при track_mismatch ставить `aria-invalid` и включать
id ошибки в `aria-describedby`; тест 1:1. P3.

### P3-7. Тестовая нестабильность под параллельной сборкой

**Доказательство:** первый прогон `pnpm --filter @localhand/web test`
параллельно с `pnpm typecheck` (сборка shared/i18n) дал
5 failed / 334 passed в 3 файлах; 4 последующих прогона (включая
нагрузку typecheck+lint) — 339/339, целевой
`AdminDeliveryCard.test.tsx` — 65/65 три раза. Похоже на гонку
сборки/ресурсов, не на новый тест; в бэклоге уже есть S5-8 deflake.
**Действие:** учитывать в S5-8; отдельный flake-тест на новый файл
не требуется. P3.

## Команды и exit (head `f386ac9`, worktree `<worktree>`)

| Команда | Exit | Результат |
|---|---:|---|
| `pnpm --filter @localhand/web test` | 0 | 38 files / **339** tests (4 прогона; первый параллельный — transient 5/334, см. P3-7) |
| `pnpm --filter @localhand/web exec vitest run src/components/admin/AdminDeliveryCard.test.tsx` | 0 | **65/65**, 3 прогона |
| `pnpm typecheck` | 0 | все пакеты + web/e2e tsconfig |
| `pnpm lint` | 0 | oxlint |
| `pnpm format:check` | 0 | prettier clean |
| `pnpm check:public` | 0 | 1242 tracked, secrets/PII не найдены |
| `pnpm check:i18n` | 0 | 716 keys, baseline 0 |
| `pnpm audit --prod` | 0 | no known vulnerabilities |
| `git diff --check main...HEAD` | 0 | clean |
| `git diff --numstat main...HEAD -- apps packages` | — | **641** additions / 7 deletions |

Не перепроверял: `LIFECYCLE_A11Y=1 playwright ...` (ручной
API/fixture-гейт; evidence `axe-lifecycle.txt` — 1 passed), API DB
suite и полный `pnpm verify` (API/spec/deps не менялись; evidence:
api 442, shared 171, openspec 11). Browser e2e ship — C-B2b/D4.

## Остаточные риски

- Rate limit in-memory и один API — принятый P3 threat model L10.
- Manual — seller-managed, не fraud-митигация; residual L4/L5,
  legal/11 OPEN.
- У ship нет rollout-флага: seller-ручка доступна сразу; это scope
  C-B2a, серверный authz/state machine на месте.
- Blocked ship визуально активен (P3-1); no-track manual edge (P3-4);
  focus после успеха (P3-2) — не security, но UX/a11y-долг до D4.
