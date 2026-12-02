# Report: S5-4 — contract surface gate (Q1.2)

> status: done · owner: Backend · tier: T1 (test-only process gate) ·
> branch: task/S5-4-contract-surface · base: ee34a93 · claim: 7a4a102 ·
> change: No spec change: test-only gate; поведение API/web не меняется.

## Summary

Добавлен контрактный гейт `packages/shared/src/contracts/contract-surface.test.ts`:
literal-карта из 31 top-level response/error-поверхности, точные отсортированные
поля через `Object.keys(schema.shape).sort()` и coverage-guard по всем объектным
экспортам `*ResponseSchema`/`*ErrorSchema` из `packages/shared/src/index.js`.
Функции `create*ResponseSchema` исключены фильтром `typeof value === "object"` +
`"shape" in value`. Гейт входит в `pnpm test`/CI без правок workflow.
§3 `docs/quality/methodologies.md` фиксирует гейт и его границу.

## AC

| AC | Статус | Evidence |
|---|---|---|
| AC-1 exact top-level fields по карте | done | 31/31 schema-cases зелёные; RED на мутанте |
| AC-2 coverage-guard всех объектных response/error | done | 29/29 экспортов покрыты; `evidence/coverage.txt` |
| AC-3 negative probe optional-поле в `CatalogResponseSchema` | done | RED 1 failed / 31 passed, revert exit 0, GREEN 32/32; `evidence/negative-probe.txt` |
| AC-4 shared test + verify | shared done, verify — оркестратор | shared 218/218 exit 0; `evidence/shared-test.txt` |
| AC-5 §3 methodologies | done | [methodologies.md §3](../../../../../docs/quality/methodologies.md) |

## RED / GREEN

- **GREEN baseline:** `pnpm --filter @localhand/shared test src/contracts/contract-surface.test.ts` — 32/32, exit 0.
- **RED (mutant, не коммитится):** временное `probe: z.string().optional()` в
  `CatalogResponseSchema`; `CatalogResponseSchema` case падает с
  `expected [ 'hasMore', 'page', 'pageSize', 'probe', 'products', 'total' ] to
  deeply equal [ 'hasMore', 'page', 'pageSize', 'products', 'total' ]`
  (`contract-surface.test.ts:67`); 1 failed | 31 passed, exit 1.
- **REVERT:** `git diff --exit-code -- packages/shared/src/contracts/catalog.ts` — exit 0.
- **GREEN after revert:** 32/32, exit 0.
- Test написан до мутанта; production-схемы в коммит не входят.

## Coverage

- Объектных экспортов со `shape`: 69.
- Экспортов, попадающих под `*ResponseSchema`/`*ErrorSchema`: 29 — все в карте.
- Записей карты: 31 = 29 response/error + `ProductDetailSchema` + `ShopPageSchema`
  (`ApiErrorSchema`, `ProductDetailSchema`, `ShopPageSchema` — response-payload).
- Новых/лишних production-схем нет; карта совпадает с текущими экспортами.
- Список — `evidence/coverage.txt`.

## Команды и exit codes

| Команда | Exit |
|---|---|
| `pnpm --filter @localhand/shared build` | 0 |
| `pnpm --filter @localhand/shared test` | 0 — 15 files, 218 tests |
| `pnpm --filter @localhand/shared test src/contracts/contract-surface.test.ts` | 0 — 32 tests |
| `pnpm --filter @localhand/shared typecheck` | 0 |
| `pnpm exec oxlint packages/shared/src/contracts/contract-surface.test.ts` | 0 |
| `pnpm exec prettier --check packages/shared/src/contracts/contract-surface.test.ts` | 0 |
| negative probe RED / revert / GREEN | 1 / 0 / 0 |
| `pnpm verify` (полный) | не запускался — оркестратор |

Логи: `evidence/shared-build.txt`, `shared-test.txt`, `typecheck.txt`, `lint.txt`,
`format.txt`, `green-targeted.txt`, `negative-probe.txt`. Абсолютные пути в логах
нормализованы до `<worktree>`.

## Границы

- Изменено: новый тест, §3 docs, report/handoff/evidence этой задачи.
- Не тронуто: production-схемы `contracts/*.ts` (мутация отревёрчена),
  `index.ts`, API/web, CI workflow, state/board/README, OpenSpec, миграции,
  зависимости.
- Non-goals соблюдены: нет рекурсивного snapshot, snapshot-файлов, property/fuzz,
  проверки request-схем/enum.

## Files

- `packages/shared/src/contracts/contract-surface.test.ts` (new, 83 lines).
- `docs/quality/methodologies.md` (§3, +7).
- `.scrum/sprints/5/tasks/S5-4/{report.md,handoff.md,evidence/}`.

## Осталось

- Ревью не-автора, PR, полный `pnpm verify`, merge — вне owns этой задачи.
- Блокеров нет.

## Orchestrator addendum (02.12.2026)

- `pnpm verify` на `edebf30` + evidence: exit 0 — shared **218**, web
  **399**, API **492**, strict **12/12**
  ([evidence](evidence/orchestrator-verify.txt)).
- Full verify включает новый `contract-surface.test.ts` в `pnpm test`/CI.
