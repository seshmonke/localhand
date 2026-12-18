# Review: PR #87 — i18n package/init (S4-1a)

> **Context:** `status: approved` · `updated: 2026-11-28` ·
> `owner: reviewer (не автор)` · `sprint: 4` · `task: S4-1a` ·
> `change: No spec change: i18n refactor` ·
> `base: main@1feb949` · `head: task/S4-1a-i18n-package@5528a8f` ·
> links: [PR #87](https://github.com/seshmonke/localhand/pull/87) ·
> [brief](../sprints/4/tasks/S4-1/brief.md) ·
> [report](../sprints/4/tasks/S4-1/report.md) ·
> [handoff](../sprints/4/tasks/S4-1/handoff.md) ·
> [evidence](../sprints/4/tasks/S4-1/evidence/a/) ·
> [ADR 0006](../../docs/stack/adr/0006-i18n.md) ·
> [DoD](../../docs/quality/dod.md) ·
> [sprint](../sprints/4/sprint.md) ·
> [prior review](86-s4-1-i18n.md)

## Инкремент

- Task: `S4-1a` — package/init slice; Tier T1 (refactor, no behavior).
- PR: #87, base `1feb949`, head `5528a8f`; один коммит
  `5528a8f feat(i18n): add typed ru catalog and web bootstrap`.
- Change: `No spec change: i18n refactor`; specs не менялись,
  `openspec validate --all --strict` 9/9.
- Diff: 21 файл, +475/−6; code+tests ≈ **115** строк (report:16).
  Scanner/baseline/`check:i18n`/`index.html`/UI-тексты отсутствуют —
  scope A соблюдён; B/C не затронуты (report:30-35).
- Evidence: `.scrum/sprints/4/tasks/S4-1/evidence/a/`; report/handoff
  прочитаны.

## Вердикт

**APPROVE.** Новых P0/P1 нет; блокирующих нет. Один P2 — перенесённый
drift путей в ADR/sprint (не внесён этим PR, закрыть в S4-1b/до close).
P3 — качество тестов и шум evidence; закрыть в B/2/S4-4 или долгом.

Срез A закрывает свой AC: typed `ru`/`t`/plural/init, web
react-i18next init, без миграции UI. `pnpm verify` 0, CI verify pass,
web 221/221, OpenSpec 9/9, бандл в бюджете. Типы `t` и react-i18next
проверены отдельными probe, а не только чтением теста.

## Проверки (команды и exit)

| Команда / проверка | Exit | Результат |
|---|---:|---|
| `pnpm install --frozen-lockfile` (worktree, HEAD `5528a8f`) | 0 | lock up to date; supply-chain policy pass |
| `pnpm verify` (worktree, HEAD `5528a8f`) | 0 | typecheck, lint, format, check:public, tests, build, OpenSpec |
| CI `verify` на `5528a8f` | pass | GitHub Actions, 1m37s |
| CI `review-gate` | fail | нет label `reviewed`; ожидаемо до ревью |
| `pnpm --filter @localhand/web test` | 0 | 26 files, 221/221 |
| `pnpm --filter @localhand/i18n test` | 0 | 4/4 |
| `pnpm --filter @localhand/web exec vitest run src/i18n.test.ts` | 0 | 1/1 |
| probe `t("unknown.key")` в package | 0 | `@ts-expect-error` потреблён; unknown key отклонён |
| probe `t("unknown.key")`/`i18n.t("unknown.key")` в web | 0 | оба отклонены; `t("cart.item",{count:2})` типизирован |
| probe `useTranslation` без provider (react-i18next) | 0 | рендерит «товара»; плагин реально подключён |
| `pnpm --filter @localhand/web build` (head) | 0 | 664.29 kB / 187.88 kB gzip |
| `pnpm --filter @localhand/web build` (main `1feb949`) | 0 | 613.13 kB / 171.61 kB gzip |
| delta к main | — | +51.16 kB raw / +16.27 kB gzip = +8.34% / **+9.48%**; ADR 0004 ≤+10% и ≤+20 KiB — pass |
| `git diff --check main...head` | **2** | только trailing whitespace в `evidence/*.txt`; без `.scrum/**` — 0 |
| `openspec validate --all --strict` | 0 | 9/9 (в `verify`) |
| `pnpm check:public` | 0 | 694 tracked files, secrets/PII не найдены |
| `pnpm lint` / `format:check` / `typecheck` | 0 | в `verify` |
| `pnpm --filter @localhand/web exec vitest run src/components/admin/AdminDeliveryCard.test.tsx` | 0 | 37/37; повтор после флака под нагрузкой |
| `pnpm --filter @localhand/web exec vitest run src/i18n.test.ts` | 0 | 1/1 |

Примечание: первый локальный `pnpm verify` дал exit 1 — 8 web-тестов
упали по 5-секундным таймаутам/гонкам при load average ≈28
(параллельный e2e в другом worktree). Повтор без конкуренции — exit 0;
CI verify на том же SHA — pass; повтор проблемного файла — 37/37.
Это не дефект PR.

## Находки

### P2 (перенесённый, не блокирует срез A)

**Путь каталога в ADR/sprint не совпадает с кодом.**
- `docs/stack/adr/0006-i18n.md:42` и `.scrum/sprints/4/sprint.md:42`
  указывают `packages/i18n/resources/ru.ts`; фактический файл —
  `packages/i18n/src/resources/ru.ts:1`.
- Доказательство: `test -f packages/i18n/resources/ru.ts` → нет;
  `test -f packages/i18n/src/resources/ru.ts` → да; тот же drift уже
  зафиксирован в [prior review](86-s4-1-i18n.md) (P2).
- Действие: ADR 0006 правит S4-1 (в scope B); `sprint.md` — SM.
  Добавить пункт в scope S4-1b, чтобы не потерять до S4-1 close.
  Owner: S4-1b/SM; не внесён этим PR.

### P3 (не блокируют)

1. **Типовой тест проверяет `TranslationKey`, а не `t`.**
   `packages/i18n/src/i18n.test.ts:21-24` — `@ts-expect-error` на
   `"unknown.key" satisfies TranslationKey`. Фактический
   `t("unknown.key")` отклоняется (probe выше), но регрессия сигнатуры
   `t`/каста `as TFunction` тестом не ловится. Действие: добавить
   `// @ts-expect-error` на `t("unknown.key")`; owner — S4-1b/2.
2. **Web-тест не доказывает `initReactI18next`.**
   `apps/web/src/i18n.test.ts:5-8` проверяет только `i18n.language` и
   `i18n.t`; при удалении `.use(initReactI18next)` тест останется
   зелёным. Probe с `useTranslation` без provider проходит, т.е. сейчас
   интеграция верна. Действие: добавить рендер-probe; owner — S4-2.
3. **Нет отдельного RED для web init.**
   `evidence/a/red-i18n-test.txt` — только package test (модуль
   отсутствует); `report.md:27` пишет «RED/GREEN 4/4» для package.
   Brief §9 требует RED для `t`/scanner, поэтому это P3, не блокер;
   зафиксировать долг/добавить в B.
4. **Два i18n-инстанса, а не double-init одного.**
   `packages/i18n/src/index.ts:36-40` авто-инициализирует singleton;
   `apps/web/src/i18n.ts:4-7` создаёт отдельный инстанс для
   `initReactI18next`. Функционально корректно (probe), но лишний
   init/память в web. Действие: комментарий/ленивый singleton;
   owner — S4-4.
5. **`i18nReady` не ожидается.**
   `apps/web/src/main.tsx:8` — side-effect import; `apps/web/src/i18n.ts:7`
   — Promise. Корректно только из-за `initAsync: false`
   (`packages/i18n/src/index.ts:21`). Действие: `void i18nReady`/await
   или комментарий-контракт; owner — S4-2.
6. **Bundle delta не записан в evidence/report.**
   `evidence/a/verify.txt` содержит только head-размер; before/after в
   report нет. Замер ревьюера: +9.48% / +16.27 KiB gzip, бюджет
   пройден, но запас 0.52 pp / 3.73 KiB. Действие: записать дельту в
   evidence спринта; следить в S4-2/S4-3.
7. **`git diff --check` не чист из-за evidence.**
   `evidence/a/verify.txt:28` и далее — trailing whitespace в логах.
   Без `.scrum/**` — exit 0; `format:check` не покрывает `.scrum`
   (`.prettierignore`). Действие: подрезать пробелы в evidence или
   явно принять как лог; owner — B.
8. **Board/status trace.**
   `.scrum/board.json` — S4-1 `in_progress`, `pr: null`, старая ветка
   `task/S4-1-i18n-foundation`; review-артефакт — этот файл. Действие:
   SM обновляет board/status после review/merge.
9. **`escapeValue: false` и plural-варианты в `TranslationKey`.**
   `packages/i18n/src/index.ts:17-19` — для API/SMS задокументировано;
   `packages/i18n/src/resources/ru.ts:8-14` — `_one/_few/...` входят в
   `TranslationKey`, прямой вызов обходит plural. Действие: контракт в
   S4-4/S4-2, не сейчас.
10. **Evidence-счётчик 689 vs 694.**
    `evidence/a/verify.txt:21` — 689 tracked files; финальный head —
    694 (+report/handoff/3 evidence). CI verify на финальном SHA
    покрывает; self-reference evidence, не дефект. Действие: при
    желании перегенерировать evidence после финального коммита.

## Drift-проверка

- **Старые имена/пути:** найден `packages/i18n/resources/ru.ts` в
  ADR 0006:42 и `sprint.md:42`; фактический —
  `packages/i18n/src/resources/ru.ts` — P2 выше (перенесённый).
- **Будущее как текущее:** report не выдаёт W1/W2 за мигрированные;
  каталог — 6 foundation-ключей (report:35); B/C явно следующие.
- **Обещание теста без ссылки:** AC-таблица report:22-28 ссылается на
  evidence; типовой тест и web react-i18next заявлены шире, чем
  проверяют (P3 1-2); отдельного web RED нет (P3 3).
- **`No spec change`:** причина есть (refactor, ru-only, no behavior);
  specs/state/board не тронуты; archive не требуется.
- **Docs/code:** package path mismatch — P2; `docs/stack/versions.md`
  обновлён (i18next 27.2.10, react-i18next 18.0.3); lockfile точный.
- **Trace:** task S4-1a → `No spec change` → PR #87 → этот review →
  evidence; board/status обновит SM. Report/handoff не врут о статусе:
  report `done`, handoff `ready-for-review`.

## Риск-итог

- **Технический:** низкий. Package/init работает; типы `t` проверены
  probe (unknown отклонён), plural 1/2/5, init `ru`, react-i18next
  plugin — probe; dependency cycle нет; build/export резолвятся.
- **Безопасность/PII:** низкий. Секретов/PII нет; `check:public` 0;
  `escapeValue:false` — P3 для S4-4.
- **A11y/состояния:** N/A — UI не менялся; e2e/axe — S4-5.
- **Perf:** +9.48% gzip, в бюджете ADR 0004; запас мал (P3 6).
- **TDD/CI:** package RED/GREEN есть; web RED отсутствует (P3 3);
  тесты/CI не ослаблены: только добавлены build-шаги и тесты.
- **Откат:** revert squash; зависимости/каталог уходят, UI не менялся.
- **Итог:** APPROVE для S4-1a; P2-path закрыть в S4-1b/до close; P3 —
  B/2/S4-4 или debt с owner/сроком.
