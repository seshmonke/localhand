# Review: PR #94 — cart/auth/app/dev W2 i18n (S4-3b)

> **Context:** `status: approved` · `updated: 2026-11-29` ·
> `owner: reviewer (не автор)` · `sprint: 4` · `task: S4-3b` ·
> `change: No spec change: i18n refactor` ·
> `base: main@61d5868` · `head: task/S4-3b-cart-auth-catalog@ba02cae` ·
> links: [PR #94](https://github.com/seshmonke/localhand/pull/94) ·
> [brief](../sprints/4/tasks/S4-3b/brief.md) ·
> [report](../sprints/4/tasks/S4-3b/report.md) ·
> [handoff](../sprints/4/tasks/S4-3b/handoff.md) ·
> [evidence](../sprints/4/tasks/S4-3b/evidence/) ·
> [ADR 0006](../../docs/stack/adr/0006-i18n.md) ·
> [DoD](../../docs/quality/dod.md) · [prior #93](93-s4-3a-storefront-catalog.md)

## Инкремент

- Task `S4-3b` — W2 cart/auth/app/dev-срез: `CartPage` 16,
  `AddToCartButton` 5, `CartContext` 5, `LoginPage` 31, `App.tsx` 14,
  `DevPaymentCompletePage` 13, `DevPaymentsConnectPage` 11 findings →
  typed `ru.ts`. Tier **T1** (refactor, no behavior),
  `No spec change: i18n refactor`.
- PR #94, base `61d5868`, head `ba02cae`; OPEN/MERGEABLE/BLOCKED;
  `verify` pass 1m38s; `review-gate` fail — нет label `reviewed`,
  ожидаемо до APPROVE.
- Diff: 28 файлов, +891/−693. Code+tests **475** (+352/−123, baseline
  исключён), ≤ 600; docs/evidence — 539 добавлений.
- В `ru.ts` **+90** ключей: `cart.*` 24, `auth.*` 30, `app.*` 11,
  `dev.*` 23, `common.goToCatalog`, `common.toCatalog`; reuse
  `common.state.error`, `common.connectionError`, `common.retry`,
  `cart.item`.
- Baseline `334 → 239` (−95 findings / −100 occurrences), removed
  ровно записи семи целевых файлов, added 0, count-changed 0,
  deadKeys 0.
- Поведение/статусы/ошибки/authz/редиректы/токены не менялись.
  Storefront, admin, shared labels/SMS/`index.html`, specs/state/board
  не затронуты.

## Вердикт

**APPROVE.** Блокирующих P0/P1/P2-кода нет. P2.1 — trace/status в
durable-артефактах (не код, закрыть до merge/close). P3 — долг с
owner/сроком. AC по значениям, ключам, baseline, тестам, a11y и
размеру выполнены; тесты/CI не ослаблены; baseline prune не маскирует
новые нарушения.

## Проверки (команды и exit)

Worktree ревьюера @ `ba02cae`, Node 26.13.1, pnpm 12.23.0. E2E не
перезапускал: нужен локальный стек; распарсил evidence и сверил
`playwright test --list`. Код не правил, после mutation/replay worktree
чист (`git status --short` — пусто).

| Команда / проверка | Exit | Результат |
|---|---:|---|
| `pnpm check:i18n` | 0 | 125 production / 90 test files; **436 keys**, 431 production usages; **239 findings / 275 occurrences / 35 allowlisted; deadKeys 0** |
| `pnpm verify` | 0 | typecheck, lint, prettier, check:public **812** tracked / 0 secrets-PII, check:i18n, tests, build, OpenSpec 9/9 |
| `pnpm --filter @localhand/web test` (в составе verify) | 0 | **267/267**, 31 файл; i18n 4/4, shared 161/161, API 224 passed/170 skipped, scanner 8/8 |
| replay characterization на `main`-компонентах | 0 | подменил 7 production-файлов на `main:...`, прогнал web: **267/267**; восстановил |
| mutation probe: `cart.title`→«КорзинаMUT», `auth.phone.hint`→«…MUT», `dev.connect.title`→«…MUT» | **1** | targeted CartPage+LoginPage+DevPayments: **4 failed / 22 passed**; restored → **26/26** |
| `git grep -P '[\x{0400}-\x{04FF}]'` по семи файлам | 1 | совпадений нет (exit 1 = no matches) |
| `git diff --check 61d5868...HEAD` | 0 | whitespace чист (в отличие от #89–#92) |
| diff baseline `61d5868 → ba02cae` | — | removed **95**, added **0**, count-changed **0**; только 7 целевых файлов; 239 записей / 275 occurrences; целевых записей в baseline **0** |
| value-map: 90 новых ключей vs `main`-исходники | — | **90/90** значений найдены дословно (шаблоны `{{…}}` ↔ `${…}`); **90/90** ключей используются в production; 0 lost/duplicate |
| `pnpm exec playwright test --list` | 0 | **13 тестов в 8 файлах**; evidence `e2e.txt` — 13/13 |
| bundle: `index-*.js` из `verify` | — | **694 941 B** raw; `gzip -9` **192 628 B**; base 689 564/192 424 → **+5 377 B raw / +204 B gzip**; ADR 0004 pass |
| `gh pr checks 94` | — | `verify` **pass** 1m38s; `review-gate` fail — нет label `reviewed` |
| `gh pr view 94` | — | OPEN, MERGEABLE/BLOCKED, head `ba02cae`, base `61d5868`; labels `[]`; body: task, Tier T1, `No spec change`, evidence, 475, rollback |

## Находки

### P2 (не код; закрыть до merge/close)

**P2.1. Trace/status в durable-артефактах отстаёт от PR #94.**
- `brief.md:3` — `status: pending`, при этом board — `review`, report и
  handoff — `ready-for-review`.
- `.scrum/sprints/4/sprint.md:21` — строка S4-3: PR `—`,
  status `in_progress`; при этом `.scrum/board.json:176-183` —
  S4-3b `status: review`, `pr: 94`, ветка `task/S4-3b-cart-auth-catalog`.
- `report.md:15-16` — «PR #94 открыт (permission denied) — SHA передан
  координатору»; `handoff.md:22-23` — «PR #94 открыт … в worktree
  сессии». PR действительно OPEN (`gh pr view 94`), формулировка
  противоречит сама себе.
- Дрейф-находка (trace task → PR → status), повтор паттерна #89–#93.
  Действие: SM/author обновить `brief.status`, строку S4-3 в
  `sprint.md`, убрать «permission denied» из report. Owner: SM/author.

### P3 (не блокируют; owner/срок)

1. **Evidence TDD/values/axe — summary-only и снят до финального
   дерева.** `tdd-*.txt:1-13` — только dot-reporter summary без base
   SHA; `values-identity.txt:1-7` — 7 строк без команды/скрипта;
   `axe-summary.txt:1` — одна строка без raw JSON;
   `verify.txt:20` — «798 tracked files», тогда как на `ba02cae` — 812
   (лог снят в worktree до коммита docs/evidence). Ревьюер
   воспроизвёл независимо: characterization 267/267 на `main`,
   value-map 90/90, baseline 239/275, `verify` 0 на 812 файлах,
   bundle совпал байт-в-байт. Действие: приложить base SHA, команду
   value-diff, raw axe JSON; owner: author/S4-5.
2. **A11y-набор не покрывает `LoginPage` и dev-страницы.**
   `apps/web/e2e/a11y.spec.ts:17-22` сканирует catalog/cart/checkout/
   orders (+shop); `LoginPage` (31 изменённая строка) и
   `DevPayment*` в targets не входят, хотя axe 72/0 для своего набора
   верен. DOM/ARIA/разметка не менялись, роли/labels закрыты
   `LoginPage.test.tsx:279-317` и `CartPage.test.tsx:169-183`;
   `CartPage` в axe есть. Действие: добавить Login (и dev, если
   достижимы) в axe targets или документировать исключение; owner:
   S4-5. Не блокирует: изменения текстовые.
3. **Lab LCP на dev выше 2500 ms; preview-замер не снят.**
   `e2e.txt:18-20` — `/` 3396, `/checkout` 3576, `/orders/13`
   3752 ms; `report.md:93-94` — info, budget не enforced. DoD
   perf-бюджет — preview LCP < 2500 ms, gate S4-5. Действие:
   снять preview-замер на S4-5; owner: S4-5. Для refactor без
   layout-изменений не блокирует.
4. **`report.md:107` «Stale claims: none» слишком силён.**
   Сохранены 1:1 старые формулировки `auth.aside.point2` —
   «Товары появятся в следующем обновлении кабинета.» (`ru.ts:87`) и
   `cart.note` — «…цену и наличие подтвердит продавец.» (`ru.ts:54`),
   хотя seller product management есть с S1 (#20), а оплата — с S3.
   Значения не введены этим PR; copy review W2 — отдельный явный шаг
   (`docs/tasks/04-i18n.md:46-49`). Действие: W2 copy review решает
   формулировки; не писать «none»; owner: Copywriter/S4-3c-d.
5. **Дубли значений в каталоге.** `ru.ts:26` `common.toCatalog` =
   `ru.ts:24` `common.notFound.action` («В каталог»); `ru.ts:81`
   `auth.verify.submit` = `ru.ts:18` `common.sessionExpired.login`
   («Войти»); `ru.ts:33` `app.cart` = `ru.ts:43` `cart.title`
   («Корзина»). Не collision и не wrong value; возможна
   консолидация. Действие: решить при S4-4; owner: Architect/S4-4.
6. **PR body/doc hygiene.** В PR body есть `No spec change`, но нет
   строки `No doc change: i18n refactor` (в report она есть, `:26`);
   e2e — ручной стек `localhand_s43b`/API `:3000`/web `:5173`
   (`report.md:90-94`, `handoff.md:42-45`), из committed config не
   воспроизводится. Действие: добавить `No doc change` в PR body,
   оформить e2e-runbook/стенд; owner: author/S4-5.

## Проверено по чек-листу (без находок)

- **AC/значения:** 95 findings объяснены семью файлами; 90 новых
  ключей, 90/90 значений дословно совпали с `main` после нормализации
  `{{…}}`/`${…}`; 95/95 baseline-записей имеют значение в каталоге
  (0 missing); mutation probe валит targeted-тесты на подменённом
  значении. Поведение/статусы/ошибки не менялись.
- **Keys/namespace:** `cart.*`/`auth.*`/`app.*`/`dev.*` + две
  `common.*`; 436/436 уникальных typed-ключей; dynamic `t()` нет;
  каждый новый ключ используется в production (90/90); `cart.item`
  (plural) переиспользован; `Trans`/HTML-инъекций нет.
- **Baseline masking:** removed 95 записей только семи файлов,
  added 0, count-changed 0; после prune целевых файлов в baseline нет;
  `check-i18n-migrated-before-prune` — 239 findings при baseline 334,
  т.е. новые нарушения не появились; scanner self-test 8/8, включая
  «refuses to mask».
- **Тесты/CI:** изменены только characterization-тесты (+5 тестов:
  App 2, CartPage 1, LoginPage 1, DevPaymentsPages 1), существующие
  assertions не ослаблены; replay новых тестов на `main`-компонентах
  — 267/267, значит это не test-after; после миграции — 267/267;
  `.github/`, конфиги, пороги не менялись.
- **Authz/секьюрити:** `safeNext`, `BuyerGuard`, `ExpiredSessionRedirect`,
  токены, API-вызовы не изменены (diff — только текст/JSX);
  `check:public` 812 / 0 secrets-PII; evidence без абсолютных путей;
  PII нет; новые зависимости нет.
- **E2E-локаторы:** e2e-файлы не менялись; `Корзина`, `Оформить`,
  `Получить код`, `Войти`, `Код из SMS` и `strong`-телефон сохранены
  значениями 1:1 (`helpers.ts:245-253`, `buyer-flow.spec.ts:66-101`,
  `layout.spec.ts:213`); `playwright test --list` — 13/8.
- **A11y/состояния:** разметка/роли/aria не менялись; loading/empty/
  error/limit состояния сохранены; cart в axe; labels/hints связаны
  через `fieldDescribedBy`; новый P3.2 — покрытие Login.
- **Perf/размер:** code+tests 475 ≤ 600; bundle +204 B gzip
  (+0.106%) ≤ ADR 0004; raw/gzip совпали с evidence.
- **Scope:** production-файлов ровно 7 + `ru.ts`; storefront/admin/
  shared/SMS/`index.html`/specs не тронуты; `.scrum` — brief/report/
  handoff/evidence.
- **Откат:** revert squash возвращает JSX и baseline; миграций/флагов
  нет.

## Drift check

- [x] Нет старых имён: `PHONE_HINT` удалён, ссылок 0; все три вызова
  `authErrorMessage` обновлены на `(error, kind, t)`.
- [ ] Доки не описывают будущее как текущее: новый код — нет; но
  report `:107` «Stale claims: none» слишком силён (P3.4).
- [x] Обещание теста = ссылка на тест/evidence; replay подтверждает.
- [x] Код и чистовик совпадают: 334→239, +90, 475, 267, 13, 72,
  +5 377/+204 — сходятся с источником.
- [x] `No doc change: i18n refactor` — в report `:26`; в PR body
  строки нет (P3.6).
- [ ] Trace task → change → PR → review → evidence → status: board
  полон (`pr: 94`, `review`), review — этот файл; brief/sprint
  отстают (P2.1).
- [x] Метрики/размеры взяты из источника (команды выше), не
  скопированы из отчёта.

## Вердикт Methodology

- **TDD/ATDD:** поведение не меняется (refactor), поэтому «RED на AC»
  неприменим; characterization-тесты добавлены до миграции
  (`tdd-characterization-before.txt` 01:58 → after 01:59, code
  `5652142` 02:06) и независимо проходят на `main`-компонентах
  (267/267). Это не test-after: тесты фиксируют старое поведение и
  падают при подмене значения (mutation probe). Исключений не нужно.
- **T2-артефакты:** N/A — T1, нет денег/authz/PII/миграций/новых
  ручек; threat model/contract/mutation/SAST не требуются.
- **Долг:** P3.1–P3.6 с owner/сроком (author/S4-5, Architect/S4-4,
  Copywriter/S4-3c-d).
- **Postmortem:** не требуется.
- **Drift:** P2.1, закрыть до merge/close.
- **Durable artifacts:** brief/report/handoff/evidence + этот review.

## Merge conditions

- [ ] P2.1 закрыт (SM/author): brief status, sprint trace, формулировка
  PR в report.
- [ ] После APPROVE — label `reviewed`; `verify` уже pass, `review-gate`
  станет зелёным.
- [ ] Squash-merge; после merge — повторный `verify` (правило
  «один мерж за раз»). P3 — в бэклог S4-5.

## Новые задачи

- [ ] P2.1 trace/status S4-3b (источник: review 94, task S4-3b).
- [ ] P3.1 evidence command/base SHA/raw axe (review 94, S4-5).
- [ ] P3.2 axe Login/dev (review 94, S4-5).
- [ ] P3.3 preview LCP (review 94, S4-5).
- [ ] P3.4 W2 copy review stale candidates (review 94, S4-3c-d).
- [ ] P3.5 consolidate duplicate values (review 94, S4-4).
- [ ] P3.6 PR `No doc change` + e2e runbook (review 94, S4-5).
