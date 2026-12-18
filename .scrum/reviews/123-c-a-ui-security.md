# Security/a11y review — PR #123 (08 C-A lifecycle read UI)

> **Context:** `status: approved` · `updated: 2026-11-30` ·
> `reviewer: scrum-security-reviewer` (independent, не автор) ·
> `sprint: 5` · `task: S5-c-a` · `change: 08-order-lifecycle` ·
> `tier: T1 UI read-only (change T2)` · `PR: #123` ·
> `head: task/S5-c-a-ui-read @ 0da6f13` · `base: main @ 1280123` ·
> links: [brief](../sprints/5/tasks/S5-c-a/brief.md) ·
> [report](../sprints/5/tasks/S5-c-a/report.md) ·
> [handoff](../sprints/5/tasks/S5-c-a/handoff.md) ·
> [copy review](../sprints/5/tasks/S5-c-a/copy-review.md) ·
> [evidence](../sprints/5/tasks/S5-c-a/evidence/) ·
> [threat model](../../docs/quality/threat-model.md) ·
> [spec](../../openspec/specs/order-lifecycle/spec.md) ·
> [DoD](../../docs/quality/dod.md)

## Решение: APPROVE

**P0 — 0, P1 — 0, P2 — 0.** P3 — 6, не блокируют мерж.
Активных уязвимостей нет; эскалация оркестратору не требуется.
Код не правил, артефакт не коммитил.

Проверено: authz/IDOR на новом read-вызове, 401/404-разделение,
PII/секреты, XSS/ссылки, rate limit и тексты, зависимости, a11y
(семантика, focus, contrast, `<ol>/<time>`, `aria-live`, чип
`seller_reported`), копирайт/юридические обещания и границы C-A
(нет C-B actions/API/spec/11).

---

## Что подтверждено (с доказательством)

### 1. Authz/IDOR и 401/404

- **Сервер (B2, не менялся этим PR):** `GET /orders/:id/events` идёт
  через `sessionGuard`, rate limit `buyer-history` 60/мин по
  `user.id`, `no-store` (`apps/api/src/orders/order-lifecycle.route.ts:86,
  307-324`). Сервис скоупит по `buyerUserId`/`sellerUserId`, чужие и
  несуществующие — `not_found` 404 без 403
  (`apps/api/src/orders/order-lifecycle.service.ts:485-514`).
  Ответ — только `{fromStatus,toStatus,actorRole,occurredAt}`
  (`packages/shared/src/contracts/order.ts:68-93`), без
  `actorUserId`/телефона/адреса/трека (spec «История переходов»).
  Тесты: `order-lifecycle.route.db.test.ts:288` (401/404 + no-store),
  `:760-782` (buyer/seller scoped events), `:817-819` (429).
- **Новый UI-вызов:** единственная точка — `fetchOrderEvents(order.id)`
  из `OrderHistory`, которая рендерится только после успешного
  `GET /orders/:id` (buyer-scoped) и на `paid+`
  (`apps/web/src/pages/OrderPage.tsx:640-646`,
  `apps/web/src/lib/api.ts:276-282`). Чужого id из пользовательского
  ввода нет; `order.id` — серверное значение.
- **401:** и страница, и история → `SessionExpiredState`
  (`OrderPage.tsx:294-302, 463-472`), кэш buyer/seller очищается
  (`lib/queries.ts:47-55`, `components/admin/SessionExpiredState.tsx:20-29`),
  новая ветка `orderKeys.events` вложена в `["orders",..]` и тоже
  очищается.
- **404 раздельно:** страница → `OrderNotFound`; история → общий
  `order.lifecycle.error` + retry, без «Заказ не найден»
  (`OrderPage.tsx:473-480, 308-318`; тест
  `OrderPage.test.tsx` «shows the generic history error for a 404 read»).
  Утечки существования заказа нет.
- **PII:** история показывает только статусы/роль/время; телефона,
  адреса, трека и внутренних кодов в DOM нет. Новых логов в PR нет;
  ошибки — только тексты без кода/провайдера (`ru.ts:170-177, 285`).
  `no-store` на ответах сохранён; persist-кэша нет (localStorage
  используется только корзиной).

### 2. XSS, ссылки, секреты, supply chain

- В диффе нет `dangerouslySetInnerHTML`/`innerHTML`/`eval`/
  `javascript:`/новых `target="_blank"`; интерполяция
  `order.lifecycle.event` экранируется React (`ru.ts:175`).
- Новых зависимостей нет (`package.json`/lockfile не тронуты);
  `pnpm audit --prod` — 0 known vulnerabilities.
- Секретов/PII в диффе и evidence нет; `pnpm check:public` — 0
  (1202 tracked files — +1 к evidence 1201 из-за добавленного
  `copy-review.md`).

### 3. A11y (320/1440, light/dark)

- Семантика: `<ol>` для истории и `<time dateTime={event.occurredAt}>`
  (`OrderPage.tsx:326-341`), регионы с `aria-labelledby`
  («История заказа», «Доставка»), `aria-live="polite"` на
  loading/error/empty/list.
- Кнопка retry — нативный `<button type="button">` с текстом
  «Повторить»; глобальный `:focus-visible` 3px ink
  (`apps/web/src/index.css:77-80`); новых disabled-действий нет
  (disabled — только существующий `SessionExpiredState`).
- Контраст: ink `#0a0a0a` на paper `#ffffff`; `text-ink/60` ≈ 5.2:1,
  `text-ink/75` ≈ 8.9:1 (10–14px) — выше AA; в dark-теме токены
  инвертированы, соотношения сохраняются.
- Чип `seller_reported`: NBSP между «об» и «отправке»
  (`ru.ts:261`, тест `DeliverySummaryCard.test.tsx:68`); чип —
  `inline-flex` в block-`div`, при 320 px shrink-to-fit переносит
  текст по пробелам, самая длинная неразрывная группа «об отправке»
  ~86 px < доступной ширины, overflow нет; axe 320 включает этот чип.
- Evidence: `axe-a11y.txt` (buyer pages incl `/orders/:id`, 320/1440
  light/dark) и `axe-lifecycle.txt` (shipped+delivered, 8 сканов) —
  passed; перепроверить e2e не мог (manual gate, см. «Команды»).

### 4. Copy/legal

- `delivery.sellerManaged.hint` соответствует поведению: buyer confirm
  manual → `buyer_confirm_unavailable`
  (`apps/api/src/orders/order-lifecycle.state.ts:121-133`), seller
  confirm — с evidence+ack (`:144-170`). То есть «подтвердить может
  только продавец» — не ложное обещание; трекинг не обещан.
- `seller_reported` — «Продавец сообщил об отправке», не «В пути»/
  «Доставлено»; `order.lifecycle.empty` не обещает переходов;
  `order.lifecycle.rateLimited`/`payment.read.rateLimited` называют
  состояние и действие; «Подождите минуту» совпадает с окном
  `timeWindow: "1 minute"` (`order-lifecycle.route.ts:112-118`).
- Деньги не искажены: платёжные строки не менялись, новых обещаний
  «деньги продавцу/платформа держит» нет; hint про доставку деньги
  не упоминает.
- `Text:` в PR есть; Copywriter review не-автора — APPROVE на
  `6dc5691`; после него только docs-коммит (`git diff 6dc5691..0da6f13`
  = `copy-review.md`), значения строк не менялись.

### 5. Границы C-A

- Нет изменений `apps/api`, `openspec/specs/`, change `11`, нет
  зависимостей. В UI нет C-B actions: нет POST/PATCH/DELETE, ack/
  deliver/evidence/ship; тесты явно проверяют отсутствие
  «Подтвердить получение»/«Оплатить» после оплаты.
- Изменён только чекбокс B7 в `openspec/changes/archive/2026-12-18-08-order-lifecycle/tasks.md`
  (не spec) и `.scrum/*` в docs(scrum)-коммите — см. P3-5.

---

## P3 (не блокируют)

### P3-1. Focus/анонс после retry истории

**Доказательство:** error-состояние с кнопкой «Повторить» и успешный
список — взаимоисключающие ветки (`OrderPage.tsx:308-318` vs
`:320-346`). После успешного retry сфокусированная кнопка размонтируется,
фокус уходит на `<body>`; новый `<ol aria-live>` монтируется уже с
контентом, поэтому live-region может не анонсироваться. Тот же паттерн
уже есть у retry оплаты (`:574-585`) — не регрессия этого PR.
**Действие:** оставить кнопку смонтированной с `aria-disabled` либо
переводить фокус на `<h2 tabIndex={-1}>` истории после успеха; держать
постоянный `role="status"`; добавить keyboard-тест. Не WCAG A/AA fail,
axe не ловит.

### P3-2. Стрелка в событии истории для screen reader

**Доказательство:** `order.lifecycle.event` = `{{from}} → {{to}}`
(`ru.ts:175`), рендер в `<ol>` (`OrderPage.tsx:326-341`). Визуально
понятно, но SR может прочитать/пропустить «стрелку», и связь «затем»
остаётся только в порядке списка.
**Действие:** добавить `sr-only`-связку («затем») или текст
«{{from}}, затем {{to}}» через Copywriter (T0) + обновить тест 1:1.

### P3-3. Lifecycle axe — env-gated, не в дефолтном прогоне

**Доказательство:** `test.skip(process.env.LIFECYCLE_A11Y !== "1", …)`
(`apps/web/e2e/a11y.spec.ts:190-193`); причина — нужен API без
delivery provider. Browser e2e по политике проекта — ручной локальный
гейт, не CI (`apps/web/playwright.config.ts:3-13`), evidence
`axe-lifecycle.txt` passed. То есть сегодня доказательство есть, но
регрессию shipped/delivered/history/чипа CI не поймает.
**Действие:** внести прогон в D4/owner QA чек-лист (уже есть в
handoff) или поднять CI-fixture с `DELIVERY_PROVIDER=manual`.

### P3-4. Журнал текстовых решений неполон

**Доказательство:** `docs/design/copy-decisions.md:3` — `updated:
2026-11-29`, хотя добавлена секция C-A (`:111-121`). Переименование
`delivery.status.manual` «Ручной трек» → «Доставка продавцом» и
оставшиеся seller-строки «Ручной трек»/«Ручной трек сохранён.»
(`ru.ts:384,396`) в журнале не зафиксированы — только в PR body/
handoff/copy review.
**Действие:** добавить строку решения (или явное «вне скоупа») и
обновить `updated`; это T0, не блокер.

### P3-5. Report/handoff расходятся с содержимым ветки

**Доказательство:** `report.md:72` — «API/spec/11/state/board не
тронуты», `handoff.md:23,37` — «no … state/board», «Не менять …
state/board/README»; при этом ветка меняет `.scrum/README.md`,
`state.json`, `board.json`, `sprint.md`, `events.jsonl` (docs(scrum)
commit; PR body это признаёт). `brief.md:42` прямо запрещает трогать
state/board.
**Действие:** исправить формулировки report/handoff; правку
state/board/README закрепить за SM/оркестратором (не security, процесс).

### P3-6. 429 в seller-таблице без теста

**Доказательство:** `AdminOrdersPage.tsx:30-42` маппит 429 в
`rateLimited`, но в `AdminOrdersPage.test.tsx` нет 429-кейса (grep
пуст); buyer-список покрыт (`OrdersPage.test.tsx`, тест «shows a 429
hint…»). Дополнительно: у `GET /orders/:id/payment` нет app-level
rate-limit, поэтому `payment.read.rateLimited` — защитный текст под
upstream 429.
**Действие:** добавить seller-тест по образцу buyer-теста либо
зафиксировать покрытие через `PaymentReadStatus` unit-тест.

---

## Команды и exit (head `0da6f13`, worktree `<worktree>`)

| Команда | Exit | Результат |
|---|---:|---|
| `pnpm typecheck` | 0 | shared/i18n build + все пакеты |
| `pnpm lint` | 0 | oxlint |
| `pnpm format:check` | 0 | prettier clean |
| `pnpm check:public` | 0 | 1202 tracked files, secrets/PII не найдены |
| `pnpm check:i18n` | 0 | 670 keys, 665 production usages, baseline 0 |
| `pnpm --filter @localhand/web test` | 0 | 37 files / 298 tests |
| `pnpm openspec:validate` | 0 | 11/11 strict |
| `git diff --check main...HEAD` | 0 | clean |
| `pnpm audit --prod` | 0 | no known vulnerabilities |
| `gh pr checks 123` | — | `verify` pass; `review-gate` fail (ожидаемо до approve) |

**Не запускал (ограничение review):** API/DB-сьюты — в окружении нет
`DATABASE_URL_TEST`, `apps/api` этим PR не менялся (B2 проверен в
#122); Playwright/axe e2e — ручной локальный гейт, требует поднятого
dev-стека с delivery-less fixture; проверены author-evidence
`axe-a11y.txt`/`axe-lifecycle.txt` и статический разбор.

## Остаточные/accepted (не блокеры)

- **Legal manual delivery OPEN:** threat model L4 и security review #112
  фиксируют residual «подделка evidence/terms; 11 dispute; legal
  review OPEN». Текст hint честный, но manual provider нельзя включать
  в прод до закрытия legal review (owner gate).
- In-memory rate limit, один API-инстанс (L10, P3); `actorUserId`/PII
  в БД остаются по дизайну (retention — owner).
- Старые `paid`-заказы без событий показывают empty state — по спеке.

## Вердикт

**APPROVE.** P0/P1/P2 нет; P3-1…P3-6 — полировка a11y/процесса/тестов,
не security-дефекты. Merge не блокирую.

---

## Re-review head `9dc76f5` (2026-11-30): APPROVE

Micro-check после APPROVE. Production UI заморожен: `git diff
6dc5691..9dc76f5 -- apps packages ':!*test*' ':!*.spec.ts'` — пусто;
`packages/i18n` и `apps/web/e2e/a11y.spec.ts` не менялись;
`apps/api`/`packages/shared`/`openspec/specs` — 0. Изменились только:
`e2e/delivery-flow.spec.ts` (label 1:1), `AdminOrdersPage.test.tsx`
(+seller 429), `OrderPage.test.tsx` (+history loading), RED evidence,
verify/green/size, report/handoff, copy-decisions, `.scrum` trace.

**Authz/PII/a11y:** без изменений — новых ручек, вызовов, строк и
DOM нет; новые тесты используют существующие фикстуры, PII/секретов
нет. `delivery-flow.spec` заменил «Ручной трек» → «Доставка продавцом»
с `exact:true`, проверки не удалены/не ослаблены.

**RED evidence:** `red-web-final.txt` — 20 failed / 280 passed против
pre-fix UI, включая оба новых теста; абсолютных путей/PII нет
(`<worktree>`); size 698 ≤ 1200.

**Закрыто:** P3-4 (copy-decisions: `updated: 2026-11-30` + строка
rename `delivery.status.manual`), P3-5 (report/handoff: trace
board/state/sprint — SM, API/spec/11 не тронуты), P3-6 (seller 429
test). **Остаются accepted:** P3-1 focus/анонс после retry, P3-2
стрелка истории, P3-3 env-gated lifecycle axe (D4), плюс
зафиксированный автором P3: detail-payment 429 hint
(`AdminOrderPage.tsx:190` — boolean error, без `rateLimited`).

**Команды (head `9dc76f5`, exit):** `pnpm typecheck` 0 · `pnpm lint` 0 ·
`pnpm format:check` 0 · `pnpm check:public` 0 (1204 files) ·
`pnpm check:i18n` 0 · `pnpm --filter @localhand/web test` 0
(37 files / **300 tests**) · `pnpm openspec:validate` 0 (11/11) ·
`git diff --check main...HEAD` 0 · `pnpm audit --prod` 0. CI на момент
review: `verify` pending, `review-gate` fail (ожидаемо до approve).

**Вердикт: APPROVE.** Новых P0/P1/P2 нет; P3 не блокируют.
