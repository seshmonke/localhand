# SDD ledger — S5-2-fixes-api

> Change `09-orders-pagination` · Tier T1 · base `0c1b691` · branch
> `task/S5-2-fixes-api` · owner Backend · 02.12.2026.

## Проверка до старта

| Проверка | Стык | Решение |
|---|---|---|
| B10 | `paymentRequestSerializer` общий для всех access-log запросов | Срезать query только у payment callback и двух списков; остальные маршруты не менять. |
| B4/B9 | Пустая страница и число SQL | Не вызывать loaders при пустой странице; считать SQL списка отдельно от session/auth. |
| B8/D1/D2 | Tie на границе и 1→2→1 | Тест на реальной БД; отрицательная проба для уже верного keyset. |
| no-store/B1 | Общий `onSend`, authz до валидации | Усилить assertions, порядок не менять. |
| D5/D8/E | Вне серверной задачи | Не закрывать; D8 plan — PBI-09-plan. |

## Статус

- [x] Code `0cfdec4`: B10, B4, B9, B8/D1/D2, no-store.
- [x] Docs/evidence `127b2e8`; RED/GREEN и negative probes.
- [x] Orchestrator `pnpm verify` на `127b2e8`: exit 0 — API 488,
      web 388, shared 186, strict 12/12
      ([evidence](evidence/orchestrator-verify.txt)).
- [ ] Независимое code review не-автора.
- [ ] Rebase на `main` после docs-PR #144, финальный verify, PR.

## Rulings

- `orderRelationsLoader` — production seam, потому что ESM module spies
  не работают; альтернатива — менять сигнатуры loaders, шире diff.
- Access-log списков теряет и `limit`; это допустимо: B10/design требуют
  `limit/total/hasCursor` в business-log, а не в access-log.
- `git diff --check` по docs/evidence даёт замечания к raw log-файлам;
  это не код и не ослабление гейта, но исправить перед merge.

## Ревью

- [x] Независимое code review (general reader; замена scrum-reviewer
      из-за лимита провайдера): **APPROVE**, SPEC PASS, D PASS,
      P3 0 блокирующих — [артефакт](../../../reviews/S5-2-fixes-api.md).
- [x] Security-ревью: **REQUEST_CHANGES** — P1 encoded-path bypass
      OAuth callback, P2 B10 encoded lists; см.
      [security-ревью](../../../../reviews/S5-2-fixes-api-security.md).
- [x] Fix `0111268`: нормализация pathname + encoded-тесты; повторное
      security-ревью **APPROVE**, P1/P2 ADDRESSED.
- [x] P3 (7) заведены в бэклог с owner/сроком 09.12.2026.
- [x] PR #145 merged `dccb3ff`; post-merge verify exit 0; P1/P2 security closed.