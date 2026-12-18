# Review: PR #98 — shared labels/SMS/shipment + strict 100% (S4-4)

> **Context:** `status: approved` · `updated: 2026-11-29` ·
> `owner: reviewer (не автор)` · `sprint: 4` · `task: S4-4` ·
> `change: No spec change: i18n refactor` ·
> `base: main@13c5c30` · `head: task/S4-4-shared-sms-meta@721ab27` ·
> links: [PR #98](https://github.com/seshmonke/localhand/pull/98) ·
> [brief](../sprints/4/tasks/S4-4/brief.md) ·
> [report](../sprints/4/tasks/S4-4/report.md) ·
> [handoff](../sprints/4/tasks/S4-4/handoff.md) ·
> [evidence](../sprints/4/tasks/S4-4/evidence/) ·
> [ADR 0006](../../docs/stack/adr/0006-i18n.md) ·
> [DoD](../../docs/quality/dod.md) · [prior #97](97-s4-3d2-products-list-catalog.md)

## Инкремент

- Task **S4-4** — последние 5 runtime-findings в typed `ru.ts`:
  `ORDER_STATUS_LABELS` уходит из `packages/shared`, SMS-шаблон →
  `sms.auth.code`, shipment `"Не указан"` → `common.notSpecified`,
  `index.html` meta — allowlist, baseline **5 → 0**, strict gate. Tier
  **T1** (refactor, no behavior), `No spec change: i18n refactor`.
- PR #98, base `13c5c30`, head `721ab27` (code `44a82d8`); OPEN,
  MERGEABLE; CI `verify` **pass** 1m18s; `review-gate` fail — нет label
  `reviewed`, ожидаемо до APPROVE.
- `ru.ts` **653 → 658** (check:i18n; +5 ровно: `common.notSpecified`,
  `sms.auth.code`, `order.status.new|payment_pending|paid`); **0**
  removed, **0** изменённых существующих значений. Dynamic `t()` нет.
- `packages/shared` deps — только `zod`; импортов i18n нет;
  `ORDER_STATUS_LABELS` в коде **0**; web-хелпер
  `orderStatusKey/orderStatusLabel` на литеральных ключах
  (`order-status.ts:4-29`), exhaustiveness через
  `Record<OrderStatus, OrderStatusKey>`.
- SMS: `t("sms.auth.code", { code })`
  (`smsru.provider.ts:25`), текст побайтно тот же
  (`ru.ts:82` = `Local Hand: код подтверждения {{code}}. Никому не сообщайте.`);
  API dependency `@localhand/i18n: workspace:*` + lockfile; plain text,
  code — только цифры (`otp.ts:18`).
- Shipment: `t("common.notSpecified")` вместо трёх литералов
  (`shipment.service.ts:516-527`); DB-тест без snapshot проверяет
  `cityName/pointAddress/recipientName = "Не указан"`; значения/поля
  те же.
- `apps/web/index.html` **не изменён** (`git diff --exit-code` → 0);
  allowlist — только reason, `texts`/`kinds` те же; 35 allowlisted
  occurrences до/после.
- Baseline **5 → 0** (−5 findings / −7 occurrences, 0 added), deadKeys
  **0**; strict probe: временная кириллица → exit **1**; restore → **0**;
  `--update-baseline` при probe отказывается маскировать (exit **1**).
- Тесты: web **284/284** (37 файлов), shared **161/161** (12), i18n
  **4/4**, API **396/396** с БД (43; без БД 225 passed / 171 skipped);
  targeted: helper 2/2, shared order 33/33, SMS+shipment DB 8/8;
  replay characterization на `13c5c30` — **8/8**. E2E evidence 13/13,
  axe 72/0 (не перезапускал e2e — нужен ручной стек).
- Bundle: независимый build — base `index-m4oBGoIJ.js` raw **709 893** /
  gzip6 **194 297**; head `index-D3678FOx.js` raw **710 413** / gzip6
  **194 413**; delta **+520 B raw / +116 B gzip (+0.073% / +0.060%)**,
  ADR 0004 pass.
- Code+tests **155** (<600); specs/state/board/index.html/e2e/CI не
  тронуты; откат — revert squash.

## Вердикт

**APPROVE.** Блокирующих P0/P1/P2-кода нет: key collision, wrong value,
lost keys, baseline masking, ослабление тестов/CI, authz/PII/HTML и
смена поведения не найдены. P2.1 — trace/status в durable-артефактах
(не код), закрыть до merge/close. P3 — долг с owner/сроком. AC по
shared/helper, SMS, shipment, meta, baseline, тестам, a11y и размеру
выполнены; откат — revert squash.

Отдельно про T1/TDD: это behavior-preserving refactor. Characterization
написаны до refactor: evidence 8/8; независимый replay двух новых
тестов на `13c5c30` — **8/8**, значит это не test-after. Для новой
web-логики есть настоящий RED (модуль отсутствует) → GREEN 2/2.
Значения 5/5 совпадают с `main`; mutation-гейт T2 не применим (T1).

## Проверки (команды и exit)

Review worktree @ `721ab27`; код не правил, после проверок
`git status --short` пуст. E2E полностью не перезапускал: нужен ручной
стек; сверил committed evidence и `playwright test --list`.

| Команда / проверка | Exit | Результат |
|---|---:|---|
| `pnpm check:i18n` (head) | **0** | 126 production / 96 test files; **658 keys / 653 usages**; **0 baselined / 0 occurrences**; 35 allowlisted; baseline **0**; deadKeys **0** |
| `pnpm check:i18n` (base `13c5c30`) | **0** | 125 / 95; **653 keys / 648 usages**; **5 baselined / 7 occurrences**; 35 allowlisted; baseline 5 |
| strict probe: `apps/web/src/i18n-probe.ts` → `pnpm check:i18n` | **1** | `+ apps/web/src/i18n-probe.ts (string): Кириллица вне каталога`; `--update-baseline` — exit **1**, `refusing to mask`; restore — exit **0** |
| `pnpm verify` | **0** | typecheck, lint, prettier, check:public **907 tracked / 0 secrets-PII**, check:i18n, web **284/284**, i18n **4/4**, shared **161/161**, API 225 passed / 171 skipped, build, OpenSpec **9/9** |
| `pnpm --filter @localhand/api test` с `DATABASE_URL_TEST` | **0** | **43 files, 396/396** (clean DB `pr98_review_test`) |
| targeted `sms-provider.test.ts` + `shipment.manual.db.test.ts` | **0** | **8/8** с чистой БД; exact SMS и stored `"Не указан"` |
| replay новых тестов на base `13c5c30` | **0** | **8/8** — characterization валидны на старом коде, не test-after |
| `pnpm --filter @localhand/web test` | **0** | 37 files, **284/284** |
| `pnpm --filter @localhand/shared test` | **0** | 12 files, **161/161** |
| `pnpm --filter @localhand/i18n test` | **0** | **4/4** |
| `vitest run src/components/orders/order-status.test.ts` | **0** | **2/2** (RED evidence — модуль отсутствовал) |
| `playwright test --list` | **0** | **13 tests in 8 files**; `.last-run` в evidence — 13 passed |
| key inventory `ru.ts` main → head | — | **653 → 658** по `check:i18n`, +5 ровно, **0 removed**, **0 changed values**; все 5 в production |
| `git diff --exit-code 13c5c30...HEAD -- apps/web/index.html` | **0** | файл не изменён; meta/title те же |
| `grep ORDER_STATUS_LABELS apps packages scripts` | **1** | совпадений нет (exit 1 = no matches); shared deps только `zod`, i18n-импортов нет |
| `git diff --name-only 13c5c30...HEAD` | — | только task docs/evidence + 12 code/script/lockfile; `openspec/`, `docs/`, `state/board`, e2e, CI — **нет** |
| `git diff --check 13c5c30...HEAD` | **2** | только evidence: trailing whitespace в `evidence/verify.txt` + blank line at EOF в 10 файлах; source/prettier чист |
| bundle (independent build, zlib gzip level 6) | — | raw **+520 B**, gzip **+116 B**; base/head sha и размеры совпали с evidence; ADR 0004 pass |
| `pnpm check:public` | **0** | **907 tracked / 0 secrets-PII**; тестовые данные вымышленные |
| `gh pr checks 98` | — | `verify` **pass** 1m18s; `review-gate` fail — нет label `reviewed`, снимается после APPROVE |

## Находки

### P0/P1

Нет.

### P2 (не код; закрыть до merge/close)

**P2.1. Trace/status в durable-артефактах расходится с PR #98.**
- `report.md:27` — «Push недоступен (permission denied); SHA и ветка
  локальные, **PR нет**»; это противоречит `report.md:111`
  («review PR #98»), `report.md:122` («PR #98 открыт»),
  `handoff.md:28`, PR #98, `board.json` (`S4-4`, `status: review`,
  `pr: 98`) и `state.json` (`PR #98 open, review in flight`).
- `sprint.md:24` — S4-4: PR `—`, status `in_progress`;
  `board.json`/`state.json` уже `review` / PR 98.
- Смежное: `sprint.md:21` — S4-3 `#93–#96`, хотя #97 тоже W2-миграция
  (board: `#93–#97`, migration done).
- Действие: автор правит summary `report.md` (строка 27); SM ставит в
  `sprint.md:24` PR `#98` / `review` (и, при желании, `#97` в строку
  S4-3), после merge — `done`. Код не блокирует. Owner: author/SM.

### P3 (не блокируют; owner/срок)

1. **Evidence снят до финального коммита: устаревшее имя и счётчик.**
   `evidence/shared-no-i18n.txt:14-16` цитирует
   `const ORDER_STATUS_LABELS: Record<OrderStatusKey, () => string>` в
   `apps/web/src/components/orders/order-status.ts`, но в head там
   `ORDER_STATUS_LABEL_BUILDERS` (`order-status.ts:18,29`). В
   `evidence/verify.txt:20` — `872 tracked files`, в head —
   **907** (task docs добавлены после прогона; `pnpm verify` на head —
   exit 0, 907/0). AC «0 `ORDER_STATUS_LABELS` в shared/коде» это не
   ломает: независимый grep даёт 0. Действие: перегенерировать
   evidence на `721ab27` или пометить снимок как pre-commit; owner:
   author/S4-5. Не блокирует.

2. **Split-brain значения `"Не указан"`: `common.notSpecified` vs
   `delivery.missingValue`.**
   `ru.ts:21` и `ru.ts:240` содержат одинаковый текст; shipment пишет
   первый (`shipment.service.ts:516-527`), а `DeliverySummaryCard`
   определяет «missing» сравнением со вторым
   (`DeliverySummaryCard.tsx:45-46`), тест карточки хардкодит
   `"Не указан"` (`DeliverySummaryCard.test.tsx:139-168`). Сегодня
   значения совпадают, поведение то же; но cross-key инвариант не
   покрыт тестом: copy-правка одной клавиши заставит новые manual
   snapshot’ы показывать placeholder-строки вместо скрытия (и убирает
   `delivery.legacy`). Не P2: визуальный/косметический риск, не
   данные/деньги/security; прецедент — #97 P3.3. Действие: reuse одной
   клавиши или сравнивать обе; добавить cross-key assertion; owner:
   S4-5/next i18n.

3. **Риск хранения перевода отмечен только в task-артефактах.**
   Brief §5 и `handoff.md:50-51` фиксируют «значение из каталога на
   момент записи; при второй локали — миграция/стратегия», но ADR 0006
   «Последствия» этого не содержит, и у `shipment.service.ts:516` нет
   комментария. Это durable-данные (`order_deliveries.city_name` /
   `point_address` / `recipient_name`), а не только runtime-текст.
   Действие: одна строка в ADR 0006 или комментарий у записи; owner:
   author/S4-5. Ru-only v1, поэтому не блокирует.

4. **Evidence hygiene: whitespace/EOF и summary-only.**
   `git diff --check` — exit **2**: trailing whitespace в
   `evidence/verify.txt` (много строк) и «new blank line at EOF» в 10
   evidence-файлах; source/prettier чисты. `values-identity.txt` —
   summary-таблица без команды/скрипта; `axe-summary.txt` — только
   итог (raw axe JSON в runtime `test-results`, не в PR). Действие:
   strip whitespace/EOF, приложить команду value-diff или пометить
   summary-режим; owner: author/S4-5. Прецедент — #97 P3.4.

5. **Allowlist: устаревшая причина у test-only ключа.**
   `scripts/i18n-allowlist.json:58-59`: `common.greeting` используется
   только в `packages/i18n/src/i18n.test.ts:12`, в production — **0**
   (grep; `git log -S` — только #87/#88), поэтому «first production use
   in S4-2» неверно. Сам ключ легитимен для foundation-теста, но при
   строгом gate причина вводит в заблуждение. Действие: заменить
   reason на «foundation test-only key» или решить судьбу ключа/теста;
   owner: S4-5. Runtime-allowlist не расширялся (35 occurrences
   unchanged).

6. **Module-level `t` для статусов — принятый ru-only компромисс, не
   P2.** `order-status.ts:1,18-29` использует bound `t` из
   `@localhand/i18n`, как `DeliverySummaryCard.tsx:5-21` и
   `ProductStatusBadge`; web-страницы — `useTranslation`. Сегодня
   безопасно: `lng/fallbackLng = ru`, `supportedLngs: ["ru"]`,
   `initAsync: false`, switcher’а нет; handoff это фиксирует. При
   второй локали / `changeLanguage` бейдж не перерисуется — долг
   следующего i18n-change. Owner: S4-5/next i18n.

## A11y / security / perf

- **A11y.** Меняется только источник текста бейджа; разметка,
  `aria-hidden`-точка, `dl`, фокус и `Announcer` не тронуты. Axe-набор
  покрывает изменённые места: `/orders` (`a11y.spec.ts:21`),
  `/orders/:id` (`delivery-a11y.spec.ts:140`),
  `/admin/orders` (`layout.spec.ts:263`, `payments-a11y.spec.ts:100`),
  `/admin/orders/:id` (`payments-a11y.spec.ts:108`). Evidence: **72
  scans / 0** serious/critical; DOM/ARIA не менялись.
- **Security.** Новых ручек/authz/секретов/PII нет. SMS-текст тот же,
  `code` — только цифры (`otp.ts:18`), отправка plain-text JSON;
  `interpolation.escapeValue: false` безопасен для SMS и React-children,
  `dangerouslySetInnerHTML` нет. `check:public` — 907 tracked / 0
  secrets-PII; тестовые данные вымышленные. Новых внешних зависимостей
  нет: `i18next` уже был в web, API линкует workspace `@localhand/i18n`;
  build-порядок топологический (`pnpm -r build`), `dev`/`test`/
  `typecheck` собирают i18n до API.
- **Perf.** Raw **+520 B**, gzip **+116 B**; ADR 0004 pass. Dev lab LCP
  в evidence — 3588/3772/4000 ms, `lab-lcp-over-budget` info-only; это
  dev-стенд, не gate и не регрессия этого PR, preview LCP — S4-5.
  Новых web-зависимостей нет.
- **Данные.** Stored translation — не PII; ru-only. Риск — P3.3.

## Drift-проверка

- **Старые имена.** `ORDER_STATUS_LABELS` в `apps/packages/scripts` —
  **0**; остались только исторические `.scrum`-файлы и план
  `docs/tasks/04-i18n.md:60` (описание задачи S4-4 до закрытия). В
  evidence — stale-имя, P3.1.
- **Ключи/значения.** 653 → 658 по `check:i18n`; +5 ровно; 0 lost; 0 изменённых
  значений; 5/5 removed baseline-текстов найдены в каталоге
  (exact/SMS-interpolation). Dynamic `t()` 0.
- **Baseline.** `baseline-before.json`/`baseline-after.json` побайтно
  равны git (`diff` exit 0); removed только 5 записей целевых файлов;
  added/count-changed **0**; deadKeys 0; `--update-baseline` отказывается
  маскировать новые нарушения — masking нет.
- **Allowlist.** Diff — только reason у `index.html`; `texts`/`kinds`
  и 35 allowlisted occurrences те же; runtime-allowlist не расширен.
  Устаревшая причина `common.greeting` — P3.5.
- **Спека/доки.** `No spec change: i18n refactor` корректен: specs не
  фиксируют SMS-текст/лейблы, `OrderStatus` union и API-схемы не
  менялись; `openspec validate --all --strict` 9/9. `No doc change`
  в основном верен — ADR 0006 покрывает shared→i18n; stored-translation
  risk — P3.3.
- **«Будущее как текущее».** Нового нет. Pre-existing комментарии
  `packages/i18n/src/index.ts:18,39` упоминают S4-4/shared labels;
  после этого PR формулировка «shared labels» устарела (лейблы теперь
  в web). PR их не меняет; hygiene — S4-5.
- **Trace.** Task S4-4 → `No spec change` → PR #98 → этот review →
  evidence → `board/state: review`. Разрыв — `report.md:27` и
  `sprint.md:24` (P2.1).
- **Откат.** Revert squash возвращает shared-лейблы, SMS/shipment
  литералы и baseline 5; миграций/схем/новых внешних зависимостей нет.
  Реален.

## T1/TDD

- T1, behavior-preserving. Characterization (exact SMS, stored
  `"Не указан"`) написаны до refactor: evidence 8/8 и независимый
  replay на `13c5c30` — 8/8. Новая web-логика: RED (модуль
  отсутствует) → GREEN 2/2. `only/skip/todo`, конфиги тестов и CI не
  добавлялись/не менялись.
- Shared-тест потерял только assertion на удалённый экспорт
  (`ORDER_STATUS_LABELS`); эквивалент перенесён в
  `order-status.test.ts` (все 3 статуса → ключ + значение) и усилен
  typecheck-exhaustiveness. Ослабления нет.
- T2-гейты (contract/property/threat model, mutation/SAST, alert/RUM)
  не применимы: T1, нет изменения поведения/контрактов/схем. Если
  владелец переклассифицирует SMS/внешнего провайдера в T2 — нужен
  owner-исключение; по факту PR меняет только источник строки.

## Чеклист перед merge

- [ ] После APPROVE — label `reviewed` (снимает `review-gate`); merge
      только при зелёном `verify`.
- [ ] P2.1: автор правит `report.md:27`; SM обновляет
      `sprint.md:24` на `#98` / `review` (и `#97` в строку S4-3).
- [ ] P3.1–P3.6 — в долг S4-5/следующего i18n-change (owner, срок).
- [ ] Squash-merge; после merge — повторный `pnpm verify`; baseline
      остаётся **0**; spec archive не нужен.
- [ ] Значения, meta, поведение и API-схемы не менять.

---

Код не правил, не мержил. Review-артефакт не коммичен.
