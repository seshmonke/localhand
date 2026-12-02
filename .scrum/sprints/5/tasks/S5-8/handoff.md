# Handoff: S5-8 — hardening debt

> **Context:** `status: done` · `updated: 2026-12-02` · `owner: QA` ·
> `sprint: 5` · `task: S5-8` · `change: No spec change: tests/hardening` ·
> [brief](brief.md)

## Read-back

**Понял:** три долга Sprint 4 — (1) `CheckoutPage` replay-тест флейкует
по `findByRole` в CI, (2) i18n-сканер имеет известные ограничения
(`<Trans>`, dynamic `t`, type-only), (3) migration DB test ловит
unhandled `57P01` на cleanup. Поведение продукта не меняется; тесты не
ослабляем, timeout/retry/skip не добавляем, зависимостей не добавляем.

**Делаю:**
1. AC-1: детерминированное ожидание наблюдаемого состояния
   (навигация + загруженная страница заказа) вместо гонки с sr-only
   заголовком loading-состояния; 20 полных web-suite подряд.
2. AC-2: `<Trans i18nKey>` — учёт ключа по JSX-атрибуту; type-only
   string literal — отдельная категория и не runtime; dynamic `t` —
   явный warning с тестом; политика в `docs/tasks/04-i18n.md`.
3. AC-3: cleanup migration DB test — дождаться закрытия backend'ов
   (`pg_stat_activity` = 0) после `pool.end()` до DROP; 20× подряд.
4. `pnpm verify` с изолированной локальной PostgreSQL 18;
   report/handoff/evidence.

**Не трогаю:** production web/API, схемы, миграции, CI workflow,
`state`/`board`/`README`/`events`, OpenSpec, зависимости, чужие тесты.

**Стоп-условие:** flake не воспроизводится и детерминированное ожидание
не доказуемо; scanner policy требует нового парсера/зависимости;
57P01 требует менять общий test harness/CI — стоп и запись в report.

## Передача координатору

- Статус: done, все AC закрыты; branch `task/S5-8-hardening`,
  PR [#150](https://github.com/seshmonke/localhand/pull/150).
- AC-1: replay-тест ждёт location + загруженный заказ, затем
  синхронный heading; полный web-suite 20/20 PASS (399 tests × 20),
  assertions прежние. CI RED — run 46131945941; механизм воспроизведён
  probe'ом (detached sr-only h1).
- AC-2: scanner — `<Trans i18nKey>` usage, warning для `<Trans>` без
  static key и dynamic `t`, type-only не runtime; policy в
  `docs/tasks/04-i18n.md`; tests 11/11; `check:i18n` exit 0. RED probe
  [06a](evidence/06a-scanner-red-probe.txt): временное отключение
  type-only skip и `transKey` → 9/11, exit 1; после revert diff 0 →
  11/11.
- AC-3: cleanup ждёт `pg_stat_activity = 0` после `pool.end()` до DROP;
  migration DB test 20/20 PASS, `57P01` — 0.
- Verify: `DATABASE_URL_TEST=… pnpm verify` exit 0; web 399, API 492,
  shared 218, i18n 4, scanner 11/11, openspec 12/12.
- Осталось у координатора: review/merge, тик P1 в backlog, CI 20× —
  вне локального скоупа.
- Блокеров нет. [Report](report.md) · [Evidence](evidence/).
