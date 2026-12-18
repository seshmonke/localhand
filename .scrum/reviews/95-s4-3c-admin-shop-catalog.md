# Review: PR #95 — admin shop/shell/guard W2 i18n (S4-3c)

> **Context:** `status: approved` · `updated: 2026-11-29` ·
> `owner: reviewer (не автор)` · `sprint: 4` · `task: S4-3c` ·
> `change: No spec change: i18n refactor` ·
> `base: main@43d5696` · `head: task/S4-3c-admin-shop-catalog@4235e11` ·
> links: [PR #95](https://github.com/seshmonke/localhand/pull/95) ·
> [brief](../sprints/4/tasks/S4-3c/brief.md) ·
> [report](../sprints/4/tasks/S4-3c/report.md) ·
> [handoff](../sprints/4/tasks/S4-3c/handoff.md) ·
> [evidence](../sprints/4/tasks/S4-3c/evidence/) ·
> [ADR 0006](../../docs/stack/adr/0006-i18n.md) ·
> [DoD](../../docs/quality/dod.md) · [prior #94](94-s4-3b-cart-auth-catalog.md)

## Инкремент

- Task `S4-3c` — W2 admin-срез: `AdminShopPage` 99 findings,
  `AdminShell` 10, `AdminGuard` 5 → typed `ru.ts`. Tier **T1**
  (refactor, no behavior), `No spec change: i18n refactor`.
- PR #95, base `43d5696`, head `4235e11` (code `0d1aed8`); OPEN,
  MERGEABLE/BLOCKED; `verify` **pass** 1m21s; `review-gate` fail — нет
  label `reviewed`, ожидаемо до APPROVE.
- Diff: 24 файла, +3054/−874. Code+tests **576** (+386/−190, baseline
  исключён), ≤ 600; docs/evidence — 2478 добавлений.
- В `ru.ts` **+104** ключа: `admin.shop.*` 92, `admin.shell.*` 10,
  `admin.guard.*` 2; reuse `common.state.error`,
  `common.connectionError`, `common.retry`,
  `common.sessionExpired.inline`. Ключи только в этих трёх
  namespace; dynamic `t()` нет.
- Baseline `239 → 125` (−114 findings / −135 occurrences), removed
  ровно записи трёх целевых файлов, added 0, count-changed 0,
  deadKeys 0. `baseline-before.json` побайтно равен
  `main:scripts/i18n-baseline.json`, `baseline-after.json` — baseline
  на head (sha256 совпали).
- Поведение/валидация/статусы/ошибки/authz/редиректы/`next` не
  менялись. Admin products, cart/auth/storefront, shared/SMS/
  `index.html`, specs/state/board в PR не затронуты.

## Вердикт

**APPROVE.** Блокирующих P0/P1/P2-кода нет: key collision, wrong
value, lost keys, namespace drift, baseline masking и ослабление
тестов/CI не найдены. P2.1 — trace/status в durable-артефактах (не
код), закрыть до merge/close. P3 — долг с owner/сроком.
AC по трём файлам, ключам, значениям, baseline, тестам, a11y и
размеру выполнены; откат — revert squash.

## Проверки (команды и exit)

Worktree ревьюера `<worktree>` @ `4235e11`, Node 26.13.1,
pnpm 12.23.0. E2E не перезапускал: нужен ручной стек; распарсил
evidence, сверил `playwright test --list` и axe-targets. Код не
правил; после mutation/replay `git status --short` пуст.

| Команда / проверка | Exit | Результат |
|---|---:|---|
| `pnpm verify` | **0** | typecheck, lint, prettier, check:public **831 tracked / 0 secrets-PII**, check:i18n, tests, build, OpenSpec **9/9** |
| `pnpm --filter @localhand/web test` | **0** | **268/268**, 32 файла; в составе verify i18n 4/4, shared 161/161, API 224 passed/170 skipped, scanner 8/8 |
| `node scripts/check-i18n.mjs` | **0** | 125 production / 91 test files; **540 keys**, 535 production usages; **125 findings / 140 occurrences / 35 allowlisted; deadKeys 0** |
| diff baseline `43d5696 → 4235e11` | — | removed **114**, added **0**, count-changed **0**; removed only `AdminShopPage` 99, `AdminShell` 10, `AdminGuard` 5; вне трёх файлов removed **0**; целевых записей в baseline **0**; deadKeys `[] → []` |
| `git grep -P '[\x{0400}-\x{04FF}]'` по трём файлам | **1** | совпадений нет (exit 1 = no matches) |
| dynamic `t()` (`t(\``/переменная) по трём файлам | **1** | совпадений нет; scanner `dynamic 0` |
| key/value script: 104 новых ключа vs `main`-исходники | — | **114/114** findings объяснены; **104** новых ключа, 0 duplicate, 0 вне `admin.shop/shell/guard`, 0 lost (436 → 540), unmatched **0**; 95 значений дословно, 3 шаблона (`{{slug}}/{{rules}}`, `{{count}}` ×2), 3 фрагмента JSX, 3 rendered-branch/ASCII |
| mutation probe: `admin.shop.status.draft`→«ЧерновикMUT», `admin.guard.error.title`→«MUT Текст» | **1** | targeted AdminShopPage+AdminGuard: **2 failed / 14 passed**; restored → **16/16**, exit 0 |
| replay characterization: 3 production-файла заменены на `43d5696`, тесты head | **0** | **268/268**; restored, worktree clean. Это не test-after: characterization валиден на старом коде и валит тесты при подмене значения |
| `pnpm exec playwright test --list` | **0** | **13 тестов в 8 файлах**; evidence `e2e.txt` — 13/13; admin axe target включает `/admin/shop` (2 viewport × 2 theme) |
| `git diff --check 43d5696...HEAD` | **2** | только raw evidence: trailing whitespace в `evidence/verify.txt`; source/prettier чист (P3.1) |
| `gh pr checks 95` | — | `verify` **pass** 1m21s; `review-gate` fail — нет label `reviewed` |
| `gh pr view 95` | — | OPEN, MERGEABLE/BLOCKED, base `43d5696`, head `4235e11`, labels `[]`; body: task, Tier T1, `No spec change`, evidence, 576, rollback |
| bundle: `index-*.js` из verify | — | raw **701 434 B** (совпал с evidence); `gzip -6` **194 232 B**, `gzip -9` **193 667 B**, Vite **196.03 kB**; evidence 194 530 B — метод не указан (P3.2); бюджет ADR 0004 pass при любом замере |

## Находки

### P2 (не код; закрыть до merge/close)

**P2.1. Trace/status в durable-артефактах опережает факт merge.**
- `brief.md:3` — `status: done`, при этом PR OPEN, board —
  `status: review`, report/handoff — `ready-for-review`. До merge
  корректно `review`.
- `handoff.md:27-28` — «Push из рабочей сессии не выполнен… ветка
  осталась локальной», при этом PR #95 существует, head `4235e11`
  запушен. Формулировка устарела после push/PR.
- `.scrum/sprints/4/sprint.md:21` на head — S4-3 `PR —`, `pending`;
  `.scrum/board.json` — `pr: 95`, `review`. Строка sprint не содержит
  #95.
- Дрейф-находка (trace task → PR → review → status), повтор паттерна
  #93–#94. Действие: SM/author выставить `review` до merge (или
  обновить после merge), убрать «ветка осталась локальной», добавить
  #95 в sprint trace. Owner: SM/author. Код не блокирует.

### P3 (не блокируют; owner/срок)

1. **Evidence TDD/values/axe — summary-only, raw-артефактов нет.**
   `evidence/axe-summary.txt:4` ссылается на
   `apps/web/test-results/*/axe*results.json`, но raw JSON в ветке и
   worktree отсутствует; `e2e.txt` содержит только финальный зелёный
   прогон, flaky axe на `AdminOrderPage` — только текстом
   (`report.md:81`); `values-identity.txt:1-6` — 6 строк без
   команды/скрипта; `verify.txt` без base SHA. `git diff --check` —
   trailing whitespace в `verify.txt`. Ревьюер воспроизвёл
   независимо: 268/268 на base, mutation падает, baseline/value map
   сходятся; e2e-лог 13/13 правдоподобен. Действие: приложить raw axe
   JSON, base SHA, команду value-diff или явно указать
   summary-режим; strip whitespace в raw-логах. Owner: author/S4-5.
2. **Bundle gzip-метод не воспроизводится.** `bundle-delta.txt:2-3`
   — 194 530 B gzip; текущий артефакт даёт 194 232 B (`gzip -6`) /
   193 667 B (`gzip -9`), Vite — 196.03 kB. Raw 701 434 B совпал
   байт-в-байт; дельта в любом замере ≪ +20 KiB / +10%, бюджет
   проходит. Действие: указать compression level и команду; owner:
   author/S4-5.
3. **Lab LCP на dev выше 2500 ms; preview-замер и smoke не сняты.**
   `e2e.txt:18-20` — `/` 3264, `/checkout` 3420, `/orders/28`
   3612 ms; `report.md:102-104` — info-only. DoD perf-бюджет —
   preview LCP < 2500 ms, gate S4-5. E2E-стенд ручной
   (`report.md:100-101`, `handoff.md:42-45`) и не воспроизводится из
   committed config. Действие: preview-замер + e2e-runbook; owner:
   S4-5. Для text-only refactor не блокирует.
4. **Дубли значений в каталоге.** `ru.ts:500` `admin.shop.eyebrow` =
   `ru.ts:611` `admin.shell.eyebrow` («Кабинет продавца»);
   `ru.ts:552` `admin.shop.onboarding.title` = `ru.ts:553`
   `admin.shop.onboarding.submit` («Создать магазин»). Не collision и
   не wrong value; дублирование namespace намеренное (brief). Возможна
   консолидация. Действие: решить при S4-4; owner: Architect/S4-4.
5. **PR body/doc hygiene.** В PR body есть `No spec change`, но нет
   строки `No doc change: i18n refactor` (в report она есть,
   `report.md:25,89`). Действие: добавить в PR body; owner: author.

## Проверено по чек-листу (без находок)

- **AC/значения:** 114 findings (99+10+5) объяснены; 104 новых
  ключа, 114/114 старых строк покрыты каталогом (0 unmatched);
  значения 1:1, интерполяции `{{slug}}/{{rules}}/{{count}}/{{city}}/
  {{code}}` рендерятся как прежние `${…}` (проверено i18next
  v27.2.10 на count 0/1/2/11/1000/1234567 — без форматирования
  чисел). Существующий `AdminShopPage.test.tsx` не менялся и
  по-прежнему проверяет старые русские значения; mutation probe
  валит тесты на подменённом значении.
- **Keys/namespace:** `admin.shop.*` 92, `admin.shell.*` 10,
  `admin.guard.*` 2; 540/540 уникальных typed-ключей; 0 duplicate;
  0 вне трёх namespace; 0 lost (436 → 540); dynamic `t()` нет;
  каждый новый ключ используется в production (deadKeys 0);
  `TranslationKey` расширен, typecheck 0.
- **Baseline masking:** removed 114 записей только трёх файлов,
  added 0, count-changed 0; целевых файлов в after-baseline нет;
  hashes before/after совпали с main/head; scanner self-test 8/8
  (включая «refuses to mask»).
- **Тесты/CI:** изменён только новый `AdminGuard.test.tsx` (+56,
  один it); существующие тесты не тронуты, удалений 0; skip/only/
  todo нет; `.github`, `package.json`, lockfile, пороги, e2e-файлы
  не менялись. Replay на base-компонентах — 268/268, mutation — 2
  failed, после restore — 16/16. Web 268, i18n 4, shared 161, API
  224/170 skipped, scanner 8/8.
- **Authz/секьюрити:** `AdminGuard` diff — только текст; 401/next/
  редирект и `clearSellerQueries` не менялись; API/валидация/коды
  ошибок прежние; новых ручек/зависимостей/миграций нет.
  `check:public` 831 tracked / 0 secrets-PII; evidence без
  абсолютных локальных путей; тестовые данные вымышленные
  (`вымышленный телефон`, «Демо-магазин»).
- **A11y/состояния:** значения `aria-label`, `aria-describedby`,
  `aria-live`, roles 1:1; loading/error/empty/blocked состояния
  сохранены; admin axe target включает `/admin/shop` (heading «Ваш
  магазин»/«Настройки магазина»), shell — на всех admin-страницах;
  финальный прогон axe 72/0. Flaky dark-contrast — на нетронутой
  `AdminOrderPage`, повтор/isolated 72/0 (P3.1 — raw JSON).
- **Perf/размер:** code+tests 576 ≤ 600; bundle +6493 B raw
  (+0.934%) / ~+1.9 KB gzip (+0.987%), ADR 0004 pass ≤ +10% и
  ≤ +20 KiB; LCP dev info-only — P3.3.
- **Scope:** production-файлов ровно 3 + `ru.ts`; baseline;
  evidence/docs. Admin products, cart/auth/storefront, shared/SMS/
  `index.html`, specs/state/board не тронуты.
- **Откат:** revert squash возвращает JSX/литералы и baseline;
  миграций/флагов/API/зависимостей нет.
- **Spec/docs:** behavior не менялся, `No spec change: i18n refactor`
  обоснован; ADR 0006 актуален; `openspec validate --all --strict`
  9/9; `openspec/specs/` не менялись.

## Drift check

- **Старые имена:** `SLUG_RULES`, `statusMeta`, `DELIVERY_SAVE_ERRORS`
  удалены; ссылок 0 (grep пуст); все вызовы
  `shopErrorMessage`/`deliveryLookupErrorMessage` обновлены. **Pass.**
- **Будущее как текущее:** `brief.md:3` `status: done` до merge;
  `handoff.md:27-28` «ветка осталась локальной» при открытом PR;
  sprint trace без #95 → **P2.1**.
- **Обещание теста без ссылки:** report/TDD-таблица ссылаются на
  `evidence/`; `AdminGuard.test.tsx` и неизменённый
  `AdminShopPage.test.tsx` покрывают error/retry, guard 401,
  create/publish/blocked, logout, delivery; replay 268/268 на base.
  **Pass.**
- **`No doc change`:** причина есть (`i18n refactor`, behavior не
  меняется), но в PR body строки нет → **P3.5**; в report `:25,89`
  есть.
- **Код и чистовик:** 239→125, +104, 576, 268, 13, 72, 540/535,
  baseline hashes — сходятся с источником; независимые проверки
  выше. **Pass.**
- **Trace:** task `S4-3c` → `No spec change: i18n refactor` → PR #95
  → этот review → evidence → board `review`; brief/handoff/sprint
  отстают → **P2.1**.
- **Scope:** W2 admin shop/shell/guard; products/cart/auth/
  storefront/shared/SMS/index/specs — не тронуты. **Pass.**

## Вердикт Methodology

- **TDD/ATDD:** поведение не меняется (refactor), поэтому «RED на
  AC» неприменим; characterization-тест добавлен до миграции и
  независимо проходит на base-компонентах (268/268), mutation probe
  валит тесты на подменённом значении. Это не test-after и не
  ослабление тестов; исключений не нужно.
- **T2-артефакты:** N/A — T1; денег/authz/PII/адресов/новых
  ручек/миграций нет; threat model/contract/property/SAST/mutation
  не требуются.
- **A11y:** axe admin shop 72/0; raw JSON — P3.1; DOM/ARIA не
  менялись.
- **Perf:** бюджет pass; метод gzip — P3.2; preview LCP — P3.3.
- **Долг:** P3.1–P3.5 с owner/сроком (author/S4-5,
  Architect/S4-4, SM).
- **Postmortem:** не требуется.
- **Durable artifacts:** brief/report/handoff/evidence + этот review.

## Merge conditions

- [ ] P2.1 закрыт (SM/author): brief `status: review` до merge,
      убрать «ветка осталась локальной», добавить #95 в sprint trace.
- [ ] После APPROVE — label `reviewed`; `verify` уже pass,
      `review-gate` станет зелёным.
- [ ] Squash-merge; после merge — повторный `verify` (правило
      «один мерж за раз»); board/sprint обновить на `done`.
- [ ] P3 — в бэклог S4-5/S4-4.

## Новые задачи

- [ ] P2.1 trace/status S4-3c (источник: review 95, task S4-3c).
- [ ] P3.1 evidence raw axe/base SHA/value-diff (review 95, S4-5).
- [ ] P3.2 bundle gzip method (review 95, S4-5).
- [ ] P3.3 preview LCP + e2e runbook (review 95, S4-5).
- [ ] P3.4 duplicate values consolidation (review 95, S4-4).
- [ ] P3.5 PR body `No doc change` (review 95, author).
