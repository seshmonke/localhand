# Handoff: S5-4 — contract surface gate (Q1.2)

> status: done · owner: Backend · branch: task/S5-4-contract-surface ·
> base: ee34a93 · claim: 7a4a102

## Read-back (до правок, 2026-12-02)

- **Понял:** S5-4 — test-only контрактный гейт Q1.2. Новый
  `packages/shared/src/contracts/contract-surface.test.ts` фиксирует literal-карту
  (31 запись) точных top-level полей схем из брифа через
  `Object.keys(schema.shape).sort()`. Coverage-guard требует, чтобы каждый
  объектный `*ResponseSchema`/`*ErrorSchema` экспорт из
  `packages/shared/src/index.js` был в карте; функции `create*ResponseSchema`
  отфильтрованы (`typeof value === "object"` + `shape`). `ApiErrorSchema`,
  `ProductDetailSchema`, `ShopPageSchema` входят в карту. Negative probe —
  временное optional-поле в `CatalogResponseSchema`, RED, revert, GREEN;
  мутация не коммитится. §3 `docs/quality/methodologies.md` фиксирует гейт и
  границу.
- **Делаю:** новый тест, negative probe с evidence, §3 docs, report/handoff/
  evidence, commit своих файлов; targeted shared test + typecheck/oxlint/
  prettier; полный `pnpm verify` — оркестратор.
- **Не трогаю:** production-схемы `contracts/*.ts` (кроме временной мутации с
  revert), `packages/shared/src/index.ts`, API/web, CI workflow, state/board/
  README, OpenSpec, миграции, зависимости.
- **Стоп-условие:** схема из карты без `.shape`; тест не падает на мутанте;
  нужен рекурсивный snapshot или новая зависимость — стоп и сообщение в
  `#task-4`.

## Итог (2026-12-02)

- **Статус:** done, test-only гейт; commit в `task/S5-4-contract-surface`, без
  push/PR/merge.
- **Сделано:** новый `packages/shared/src/contracts/contract-surface.test.ts`
  (31 карта + coverage-guard, 32 теста); §3 `docs/quality/methodologies.md`;
  negative probe на `CatalogResponseSchema` с revert (мутация не коммитится).
- **RED/GREEN:** RED — 1 failed / 31 passed, `probe` в diff assertion
  (`contract-surface.test.ts:67`); revert exit 0; GREEN — 32/32 targeted,
  218/218 shared suite; build/typecheck/oxlint/prettier exit 0.
- **Coverage:** 29 экспортов response/error покрыты, карта 31 (29 +
  `ProductDetailSchema` + `ShopPageSchema`), uncovered/stale — none.
- **Передача:** ревью не-автора, PR, полный `pnpm verify` и merge — у
  оркестратора; полный verify здесь не запускался.
- **Блокеры:** нет. Детали и ссылки — [report.md](report.md).

## Orchestrator note (02.12.2026)

- `pnpm verify` evidence at `edebf30`; final `ba7cc05` is docs-only
  (orchestrator verify record, P3 wording). Full verify exit 0.
