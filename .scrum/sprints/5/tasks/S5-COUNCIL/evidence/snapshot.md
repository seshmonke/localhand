# Входной снимок консилиума Sprint 5

Снят 2026-11-30 22:13 UTC (01.12 по локальному времени).
Снимок — не приёмка и не подтверждение релиза.

| Проверка | Exit | Результат |
|---|---:|---|
| `git rev-parse origin/main HEAD` | 0 | main `5c577ee`, PR `bee5197` |
| `git diff --stat origin/main...HEAD -- apps packages` | 0 | 14 файлов, +911/−25 |
| `gh pr view 128 --json isDraft,headRefOid,mergeStateStatus,statusCheckRollup` | 0 | draft, BLOCKED; CI `verify` SUCCESS; `review-gate` FAILURE, независимого одобрения нет |
| `openspec list` | 0 | 08: 23/42; 10: 0/46 (реализация AI — вне S5) |
| `pnpm verify` и `openspec validate 08-order-lifecycle --strict` | 0 / 0 | [Свежая проверка](../../S5-c-b2b/evidence/verify-resume.txt), на кодовом дереве `438e25f`; после проверки до `bee5197` изменились только документы |
| `git show HEAD:apps/web/.env.example` | 0 | Оба buyer-флага и оба seller/files-флага по умолчанию `false` |

Срез исходных PBI [плана спринта](../../../../../../docs/tasks/05-mvp-foundation.md)
по [доске](../../../../../board.json): из девяти PBI завершён S5-5
(AI discovery); S5-1a в работе; S5-1b ждёт 08; S5-2/3/4/6/7/8 ещё не
начаты в доске. Это распределение состояний, не оценка процента трудозатрат.

В дереве на момент снимка отсутствовали `docs/legal/package.md`,
`docs/stack/adr/0008-order-lifecycle.md`,
`docs/stack/runbooks/order-lifecycle-rollback.md` и активный каталог
`openspec/changes/09-orders-pagination`. Отсутствие файла не исключает
частичной работы на другой ветке.
