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

## Read-back раунда 1 до правок

Понял: исправляю только findings 1–2. D5 частичный: axe, overflow и
проверки фокуса и объявления на 20↔5 не доказывают переход 20→20.

Делаю: отдельный fail-closed запуск browser/axe/preview с управляемыми
им API/БД и выключенными провайдерами; до OTP/посева проверяю контур
без вызова маршрутов провайдера. Сохраняю проверки discovery, отказа
до HTTP и успешного opt-in с прежними порогами.

Не трогаю: a11y-поведение продукта, runtime, SQL/миграции, OpenSpec,
CI, зависимости, state/board/ledger/review и старые сырые логи.

## Передача координатору

- Прошли: D4/D7 — opt-in 11/11 Playwright, lab p75 724/824 мс; D8 HTTP
  — 240/240 HTTP 200, максимальный p95 20,063 мс (исходный прогон).
- D5 PARTIAL: 8 axe-сканов без нарушений и overflow; имя, клавиатура,
  фокус, live announcement на 20↔5 прошли. Объявление на 20→20 остаётся
  в [S5-2-fixes-web](../S5-2-fixes-web/brief.md); runtime не менялся.
- Безопасность запуска: общий `--list` не обнаруживает спеки. Прямой
  opt-in без управляемого стека отказал до TCP/HTTP/POST, оба exit 1.
  [Проверки](evidence/browser-discovery-refusal-round1.txt).
- Не прошёл: индексный гейт D8; `Seq Scan on orders` в пяти из восьми
  снятых планов. Передать в отдельный PBI, не менять SQL/миграции в `09`.
- Не прогонял в этой задаче: D6/D9, внешний smoke, review/archive.
- Проверка предшественника `b8cbf2d` — exit 1 по навигации у обеих
  ролей после загрузки списка, не исходный TDD RED.
- [Отчёт](report.md) · [Инструкция](evidence/reproduce.md) ·
  [Opt-in](evidence/browser-opt-in-round1.txt) · [D8 HTTP/EXPLAIN](evidence/perf-run.txt).
