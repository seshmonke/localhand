# Security/a11y review — PR #124 (08 C-B1 buyer actions, behind flags)

> **Context:** `status: approved` · `updated: 2026-11-30` ·
> `reviewer: scrum-security-reviewer` (independent, не автор) ·
> `sprint: 5` · `task: S5-c-b1` · `change: 08-order-lifecycle` ·
> `tier: T1 UI (change T2)` · `PR: #124` ·
> `head: task/S5-c-b1-buyer-actions @ 0fd308c` ·
> `prior review: dbcba11 (APPROVE)` · `base: main` ·
> links: [brief](../sprints/5/tasks/S5-c-b1/brief.md) ·
> [report](../sprints/5/tasks/S5-c-b1/report.md) ·
> [handoff](../sprints/5/tasks/S5-c-b1/handoff.md) ·
> [copy review](../sprints/5/tasks/S5-c-b1/evidence/copy-review.md) ·
> [evidence](../sprints/5/tasks/S5-c-b1/evidence/) ·
> [spec](../../openspec/specs/order-lifecycle/spec.md) ·
> [design](../../openspec/changes/archive/2026-12-18-08-order-lifecycle/design.md) ·
> [threat model](../../docs/quality/threat-model.md) ·
> [DoD](../../docs/quality/dod.md)

## Решение (head `0fd308c`): APPROVE

**P0 — 0, P1 — 0, P2 — 0.** P3 — 8 (6 open + 1 deferred + 1 process),
не блокируют мерж. Активных уязвимостей нет; эскалация не требуется.
Код не правил, артефакт не коммитил.

**Условие:** мерж только с обоими флагами `false` (дефолт). Включение
confirm/ack — отдельный owner/lawyer-гейт: условия продавца ещё не
опубликованы и не показаны в UI (P3-1). Флаги — UI-only, не серверная
граница безопасности (P3-6).

Проверено: при off ack/confirm не рендерятся и не отправляют
terms/PII; evidence read остаётся; нет API/spec/11/C-B2; нет новых
P0/P1/P2; axe evidence off/on pass.

---

## Что изменилось после dbcba11

Диф `dbcba11..0fd308c` — только web UI/тесты и evidence/docs:
`ManualDeliveryAck.tsx`, `OrderPage.tsx`, `OrderPage.test.tsx`,
`terms.ts`, `.scrum/*`, `docs/design/copy-decisions.md`. API,
`openspec/`, change `11`, зависимости и флаги не менялись.

| Пункт | Статус | Доказательство |
|---|---|---|
| P1 asserts (чужой review): success confirm доказывает смену статуса | **закрыт** | Delivered-тест различает badge заказа `Доставлен` и карточку `Доставлено` (`OrderPage.test.tsx:280-282`); confirm-success — то же (`:533-535`). Один assert больше не подменяет другой. |
| P2-3 optional return_policy | **закрыт** | Submit enabled сразу после 3 обязательных, **до** optional; optional отдельно `not.toBeRequired()` (`OrderPage.test.tsx:730-742`). |
| P2-2 browser e2e confirm/ack | **deferred, P3-7** | `evidence/e2e-deferred.txt`: owner QA, срок D3, причина size 1051 + fixtures; jsdom 317 + axe off/on. |
| P3 ack только paid+ | **закрыт** | `visible = manual && (paid || shipped)` (`ManualDeliveryAck.tsx:41`); tests `new/payment_pending` hidden, `paid` shown (`OrderPage.test.tsx:369-423`). |
| P3 `key={order.id}` | **закрыт** | Ключи на confirm и ack (`OrderPage.tsx:651-657`) сбрасывают state при смене заказа. |
| P3 `aria-required` | **закрыт** | 3 обязательных checkbox `aria-required="true"` (`ManualDeliveryAck.tsx:116`), optional — нет; тест `toBeRequired()` (`:730-740`). |
| P3 copy-review 15→32, copy-decisions, terms hash | **закрыт** | `copy-review.md` 32 значения; `docs/design/copy-decisions.md` C-B1; `terms.ts:2-4` — hash placeholder, не published terms. |
| P3 verify/size evidence | **закрыт** | `evidence/verify.txt` regenerated; size **1051** additions (`size.txt`). |

---

## Что подтверждено

### 1. Флаги default false: нет рендера и нет отправки terms/PII

- `features.ts` и `.env.example` не менялись: `isTrue` принимает только
  литерал `"true"`; отсутствие переменной/`"1"`/`"TRUE"` → `false`
  (`apps/web/src/lib/features.ts:6-16`; `apps/web/.env.example:4-5`).
- Компоненты возвращают `null` **до** хуков/мутаций:
  `BuyerDeliveryActions.tsx:21-24`, `ManualDeliveryAck.tsx:24-27`.
  При off не монтируются ни форма, ни mutation.
- Off-тесты мокают только GET; `installFetchMock` бросает на любой
  незамоканный запрос (`mock-api.ts:49-51`), поэтому отсутствие
  `POST /deliver`/`POST /acknowledge` при off доказано
  `OrderPage.test.tsx:425-478` (оба off-теста). Evidence read остаётся:
  регион «Доказательства доставки» найден в ack-off тесте (`:471-473`).
- При off terms/PII не уходят: ack-body — только scope/version/hash/
  `acknowledged` (`ManualDeliveryAck.tsx:44-61`); имя/телефон/адрес в
  запрос не кладутся. Других вызовов новых API нет.
- Скрытых сетевых вызовов нет: `OrderEvidenceCard` — единственный
  безусловный (от флагов) read; это заявленный evidence read
  (`OrderPage.tsx:659-661`, `queries.ts:108-115`).

### 2. Ack: 3 scope, непредзаполненность, consent/PII, legal OPEN

- Ровно три обязательных scope `platform_role|seller_terms|pii_transfer`
  (`ManualDeliveryAck.tsx:12`), optional `return_policy` (`:53-61`).
  Начальное состояние все `false` (`:31-36`); нативные controlled
  checkbox без `defaultChecked`/autofill; submit disabled до трёх
  (`:130-136`); `aria-required` только на обязательных.
- Consent/PII: `pii_transfer` — отдельная формулировка; в сеть уходит
  только факт согласия, без ПДн (`ManualDeliveryAck.tsx:44-61`).
- Buyer scope без `manual_delivery`: shared-схема `BUYER_ACK_SCOPES`
  исключает `manual_delivery` (`packages/shared/src/contracts/order.ts:186-224`);
  API-тест → 400 (`order-lifecycle.route.db.test.ts:530-542`).
- Terms draft: `terms.ts:1-6` — DRAFT/legal OPEN; hash — placeholder,
  не published terms; `ru.ts:178` — `copy_pending`. Copywriter review
  не-автора — APPROVE по copy, legal OPEN отдельно.
- 401/404/409/429: маппинг есть (`ManualDeliveryAck.tsx:15-22`);
  429 оставляет форму/retry (`OrderPage.test.tsx:757-811`); 401/404/409
  покрыты только кодом (P3-5).

### 3. Confirm: только CDEK delivered; manual нет; replay/409; нет IDOR

- Кнопка только при `status=shipped && provider=cdek &&
  delivery.status=delivered` (`BuyerDeliveryActions.tsx:36-39`);
  manual — только hint, без кнопки (`:74-76`); тест
  `OrderPage.test.tsx:671-750`.
- `POST /orders/:id/deliver` — buyer-scoped, sessionGuard, rate 10/мин
  по `user.id`, пустое тело, `no-store`
  (`order-lifecycle.route.ts:159-180,112-118,85-87`). Чужой/неизвестный
  id → 404 до lock (`service.ts:437-455`; test `:288-330`). UI передаёт
  только `order.id` из server-scoped `GET /orders/:id`.
- Replay 200 без второго события; 409 на недопустимый переход; API
  проверяет `delivery.status=delivered` и запрещает manual
  (`order-lifecycle.state.ts:121-137`; route.db.test `:491-525`).
- 401/404/409/429: UI различает, 409/429 инвалидируют detail/events;
  401/404 без retry (`BuyerDeliveryActions.tsx:12-19,52-61`); тесты
  `OrderPage.test.tsx:643-669,813-875`.

### 4. A11y (axe 320/1440 light/dark, off/on)

- Семантика: `section` + `aria-labelledby`, `h2`; checkbox внутри
  `<label>` + `aria-describedby`; `fieldset/legend`; submit disabled;
  `aria-required` на трёх обязательных; live-region на ожидании/ошибке/
  успехе (`ManualDeliveryAck.tsx:82-137`; `OrderEvidenceCard.tsx:34-99`;
  `BuyerDeliveryActions.tsx:67-106`).
- Фокус: при открытии confirm фокус на первом действии
  (`BuyerDeliveryActions.tsx:32-34`; test `OrderPage.test.tsx:522`);
  глобальный `:focus-visible` 3px ink (`index.css:77-80`).
- Axe: e2e сканирует manual shipped off/on, проверяет наличие/
  отсутствие регионов и evidence на 320/1440, light/dark
  (`a11y.spec.ts:163-198,202-270`); evidence
  `axe-lifecycle-off.txt`/`axe-lifecycle-on.txt` — 0 serious/critical
  (повторный прогон на 0fd308c: 19.6 s / 21.4 s, 1 passed each).
  `aria-required` находится внутри сканируемого flags-on состояния.
- XSS/ссылки: React-экранирование; preview только `https://` и
  `target=_blank rel=noreferrer` (`OrderEvidenceCard.tsx:22-24,85-95`);
  `storageKey` не рендерится (test `OrderPage.test.tsx:591-596`); нет
  `dangerouslySetInnerHTML`/`innerHTML`.

### 5. Границы, supply chain, PII

- Нет изменений `apps/api`, `openspec/`, change `11`, `package.json`/
  lockfile, CI/Docker; нет seller C-B2. Diff `main...HEAD` — web/i18n +
  `.scrum`/docs/evidence; `dbcba11..0fd308c` — только 4 web-файла +
  docs/evidence.
- Зависимостей новых нет; `pnpm audit --prod` — 0 known.
- Секретов/PII в коде и evidence не найдено: `check:public` — 1229
  tracked, 0 patterns; новых логов в коде нет.
- Prompt injection: LLM-функций в PR нет — N/A.

---

## P3 (не блокируют)

### P3-1. Юридический release-gate: условия продавца не показаны

**Доказательство:** ack просит «Я прочитал условия продавца: срок
отправки, порядок возврата и стоимость доставки»
(`ru.ts:197-198`), но на странице заказа нет ни блока, ни ссылки на эти
условия (`OrderPage.tsx:655-657`); copy-review фиксирует «нужна
видимая поверхность условий продавца» и legal OPEN. Флаги `false`,
поэтому активного показа/согласия нет.
**Действие:** не включать флаги до lawyer + видимой поверхности
условий; включение — отдельный owner-гейт.

### P3-2. Focus/анонс confirm: потеря фокуса на cancel/error/success

**Доказательство:** confirm ставит фокус на первую кнопку
(`BuyerDeliveryActions.tsx:32-34`), но `onError` вызывает
`setConfirming(false)` (`:52-54`), `Отмена` — тоже (`:86-94`):
сфокусированная кнопка размонтируется, фокус уходит на `<body>`.
На успехе карточка исчезает при смене статуса (`:64`), success-live-
region нет; дизайн требует «фокус остаётся на кнопке/сообщении,
aria-live=polite» (`design.md:392-394`).
**Действие:** возвращать фокус на trigger/retry, постоянный
`role=status` для успеха; keyboard-тест.

### P3-3. Ack success: live-region монтируется вместе с текстом

**Доказательство:** `<p aria-live>` появляется только при `saved`
(`ManualDeliveryAck.tsx:92-95`); форма размонтируется, фокус теряется.
Часть SR не анонсирует live-region, созданный с контентом. Тот же
паттерн принят в C-A (#123 P3-1), но для consent-flow лучше исправить.
**Действие:** постоянный `Announcer` вне conditional + фокус на
заголовок/сообщение.

### P3-4. Axe-покрытие не включает раскрытый confirm и непустой evidence

**Доказательство:** e2e сканирует manual shipped с пустым evidence и
свёрнутым hint (`a11y.spec.ts:202-270`); CDEK-кнопка/двухшаговый
confirm, error-состояния и строки evidence (`<time>`/ссылка) не
сканируются. Это evidence-gap, не найденный axe-дефект.
**Действие:** расширить fixture: evidence-row + раскрытый confirm и
error на 320/1440 light/dark; либо owner-QA D4.

### P3-5. Ack 401/404/409 не покрыты тестами

**Доказательство:** `ackError` маппит 401/404/409/429
(`ManualDeliveryAck.tsx:15-22`), но UI-тест только для 429
(`OrderPage.test.tsx:757-811`); confirm 401/404/409/429 покрыт
(`:643-669,813-875`).
**Действие:** добавить три теста по образцу confirm.

### P3-6. Флаги — UI-only, серверные ручки остаются доступны

**Доказательство:** флаги только в web (`features.ts:10-16`);
`POST /orders/:id/deliver` и `/acknowledge` уже в main и не проверяют
флаг (`order-lifecycle.route.ts:159-235`). Прямой POST возможен при
любом значении флага; влияет только на свой заказ, чужой id — 404.
**Действие:** считать флаги rollout-переключателем UI, не authz/legal
контролем; для legal-гейта — серверный allowlist/флаг. Зафиксировать
в PR/handoff.

### P3-7. Browser e2e confirm/ack отложен на QA/D3

**Доказательство:** `evidence/e2e-deferred.txt` — owner QA, срок D3,
причина size 1051 + отдельные lifecycle fixtures; jsdom 317 + axe
off/on. Браузерный сценарий реального POST confirm/ack в этом PR не
проверяется; это принятый coverage-gap, не security-дефект.
**Действие:** QA добавляет сценарий к D3; до этого подтверждение
flow — jsdom + API-тесты B1/B2.

### P3-8 (process). `.scrum` trace в PR задачи

**Доказательство:** ветка содержит `.scrum/README|state|board|sprint|
events` (SM trace) и merge main #125 с research-доками, хотя brief
запрещает трогать state/board. Report/handoff теперь это признают
(`report.md:149`, `handoff.md:21`), API/spec/11 действительно не
тронуты.
**Действие:** SM/оркестратору закрепить trace-правки; не включать
state/board/README в PR задачи без явного решения SM. Не security.

---

## Команды и exit (head `0fd308c`, worktree `<worktree>`)

| Команда | Exit | Результат |
|---|---:|---|
| `pnpm --filter @localhand/web test` | 0 | 38 files / **317** tests |
| `pnpm -r --workspace-concurrency=1 test` (fresh `*_test` DB) | 0 | shared 171, api 442, **web 317**, i18n 4 |
| `pnpm typecheck` | 0 | все пакеты, web+e2e tsconfig |
| `pnpm lint` | 0 | oxlint |
| `pnpm format:check` | 0 | prettier clean |
| `pnpm check:public` | 0 | 1229 tracked, secrets/PII не найдены |
| `pnpm check:i18n` | 0 | 702 keys, baseline 0 |
| `pnpm build` | 0 | web/api/shared/i18n |
| `pnpm openspec:validate` | 0 | 11/11 strict |
| `pnpm audit --prod` | 0 | no known vulnerabilities |
| `git diff --check main...HEAD` | 0 | clean |
| `git diff --check dbcba11...HEAD` | 0 | clean |
| `gh pr checks 124` | — | `verify` pass; `review-gate` fail ожидаемо до approval |
| `gh pr view 124` | 0 | head `0fd308c`, OPEN, MERGEABLE; code+tests **1051** additions |

> Полный `pnpm verify` локально повторно не запускал: CI `verify` на
> `0fd308c` — pass; эквивалентный последовательный прогон всех сьютов
> (shared/api/web/i18n) — 0. Playwright/axe e2e — ручной local gate;
> author-evidence на 0fd308c pass, сам тест проверен статически.

---

## Эскалация

Активной P0/P1/P2-уязвимости нет. **APPROVE** по security/a11y с
условием: мерж только с флагами `false`; включение confirm/ack — после
lawyer, видимой поверхности условий продавца и решения
research/council. P3-1/P3-6 — owner/legal gate, P3-2/P3-3/P3-4/P3-5 —
a11y/coverage follow-up, P3-7 — QA/D3, P3-8 — process.

**Не мержил, не коммитил, код не правил.**
