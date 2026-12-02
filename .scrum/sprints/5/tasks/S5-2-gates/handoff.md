# Handoff: S5-2-gates

## Read-back до правок тестов

Понял: проверяю только D4/D5/D7/D8 для `09-orders-pagination` на базе
`6083e84` в выделенном worktree.

Делаю: постоянные Playwright/axe-проверки для обеих ролей и LCP на
собранном preview с реальным локальным API и PostgreSQL 18; потом
отдельный HTTP/EXPLAIN на 10 000 синтетических заказов. В ошибочном
сценарии подменяю только ответ списка. Acceptance после реализации
не выдаю за исторический RED #140/#141.

Не трогаю: продуктовый код, OpenSpec, CI, зависимости, Scrum state,
lease/ledger и чужие артефакты. Только локальный commit; без push/PR/merge.

## Передача координатору

- Прошли: D4/D5/D7 — 11/11 Playwright, 8 axe-сканов без нарушений и
  overflow, lab p75 712/864 мс; D8 HTTP — 240/240 HTTP 200,
  максимальный p95 20,063 мс.
- Не прошёл: индексный гейт D8; `Seq Scan on orders` в пяти из восьми
  снятых планов. Передать в отдельный PBI, не менять SQL/миграции в `09`.
- Не прогонял в этой задаче: D6/D9, внешний smoke, review/archive.
- Проверка предшественника `b8cbf2d` — exit 1 по навигации у обеих
  ролей после загрузки списка, не исходный TDD RED.
- [Отчёт](report.md) · [Инструкция](evidence/reproduce.md) ·
  [Browser](evidence/browser-run.txt) · [D8 HTTP/EXPLAIN](evidence/perf-run.txt).
