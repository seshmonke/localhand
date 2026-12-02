# SDD ledger — plan: openspec/changes/09-orders-pagination/tasks.md

Base: `6083e84`; существующий PBI S5-2, а не новый состав спринта.
Рабочая ветка `task/S5-2-pagination-gates`. Доказательства — в этой
папке; счётчик OpenSpec не заменяет проверку по AC.

| Проверка до старта | Стык | Решение |
|---|---|---|
| D4 | Страница/маршруты из #140/#141 против реального API | Зелёный happy path без стаба API; retry отдельно с управляемой ошибкой. |
| D5 + D4 | Те же страницы и фикстуры, разные проверяемые признаки | Один owner; проверки доступности не заменяют пользовательский маршрут. |
| D7 + D4/D5 | Тот же UI, но собранный preview и профиль LCP | Явно различать локальный preview и деплой, lab и field. |
| D8 + D7 | Общий CPU/диск; разные метрики и наборы данных | Замеры последовательно, отдельная perf-БД. Не менять миграции при seq scan. |
| D6/D9 + D4–D8 | Общий контракт списка; `verify` не запускает browser e2e | Отдельный `verify` оркестратора и доказательство contract gate, не подменять ими D4/D7. |
| E4 + D4–D9 | Архивация потребляет результаты всех проверок | Отдельный PR после merge и DoD; не архивировать из worker-задачи. |

- [x] D4/D7: [отчёт QA](report.md) и
      [повтор оркестратора](evidence/browser-orchestrator-replay.txt)
      на `09257a5`, 11/11, exit 0; opt-in подтверждён повторным ревью.
- [ ] D5 целиком не пройден: равноразмерные страницы не дают нового
      объявления, см. S5-2-fixes-web.
- [ ] D8: [замер](evidence/perf-run.txt) выполнен. HTTP PASS, индексный
      план FAIL (`exit 2`); [PBI-09-plan](../../../../../docs/tasks/backlog.md)
      вне состава спринта. Не считать D8 пройденным; SQL/миграции в `09` не менять.
- [x] D9: [CI-вход с мутацией](evidence/d9-ci-entrypoint-red.txt) —
      exit 1 по контрактному assertion; [без мутации](evidence/d9-baseline-verify.txt) —
      exit 0. Runtime diff отсутствует; [ревью APPROVE](evidence/d9-review.md).
- [x] D6: [`pnpm verify`](evidence/d6-orchestrator-verify-round1.txt)
      на `602b867`, exit 0.
- [ ] Сверить остальные чекбоксы по AC.
- [x] Ревью не-автора и merge train для evidence-ветки.
- [ ] Verify change и отдельный archive PR только при выполненном DoD.

### Сверка влитой реализации

- [x] [Независимый pre-archive review](evidence/pre-archive-review.md):
      `REQUEST_CHANGES` для архива, не для завершения текущих прогонов.
- [x] [Поведенческий replay B1](evidence/b1-http-red-replay.txt): `c41cc2e`
      exit 1 по HTTP assertions → `17dcf47` exit 0, 3/3 выбранных теста.
      В обоих случаях подменён только отсутствовавший импорт fixture
      codec. Это воспроизведение, не исходный RED.
- [x] [Дополнение B1](evidence/b1-http-supplement-final.txt): на
      `c41cc2e` отдельно падают next покупателя, next продавца и seller
      400 (exit 1), а обе пробы 401 проходят. На `17dcf47` — 5/5,
      exit 0. Эти дополнительные assertions написаны ретроспективно.
      [Независимая сверка B1 — APPROVE](evidence/b1-review.md).
- [ ] [Серверный RED/GREEN](../S5-2-fixes-api/brief.md): access-log и проверки DB.
- [ ] [Клиентский RED/GREEN](../S5-2-fixes-web/brief.md): keyboard/focus/live и cursor trail.
- [ ] Повторный verify-change по AC и evidence, затем отдельный архив.
- [x] PR #143 [merged](evidence/merge-pr-143.txt),
      [post-merge verify](evidence/post-merge-verify-0c1b691.txt) exit 0.

### Ревью test/evidence PR

- [x] [Независимое ревью](../../../../reviews/05-S5-2-gates.md) на
      `09257a5`: `REQUEST_CHANGES`. Наблюдения D4/D7 подтверждены,
      D5 частичный, D8 HTTP PASS/index FAIL.
- [x] Раунд 1: `09257a5..602b867`, 2/2 замечания закрыты, 0
      блокирующих. [APPROVE](../../../../reviews/05-S5-2-gates-round1.md)
      для test/evidence PR. D5 — PARTIAL; runtime/DB исправления
      остаются в запланированных brief.
- [x] [Независимый opt-in](evidence/browser-orchestrator-replay-round1.txt)
      на `602b867`: отказ до сети, затем управляемый прогон 11/11,
      exit 0; ноль delivery-вызовов.

Ruling: D9 проверяет точные верхнеуровневые поля общей схемы списка,
поскольку существующие parse-fixtures пропускали добавление optional
`hasMore`. CI уже вызывает `pnpm verify`; workflow/контракт не меняем.
См. [локальный RED/GREEN](evidence/d9-contract-probe.txt).

Ruling: D8 — наблюдение перенесено в отдельный PBI по `tasks.md`, не
исключение из DoD. Измерения на 10 000 из 11 000 не характеризуют другие
распределения; не форсируем план и не архивируем `09` на основании p95.

- [x] 09 archived 2026-12-02 as `2026-12-02-09-orders-pagination`;
      [orders-list spec](../../../../../openspec/specs/orders-list/spec.md)
      created; strict 12/12 — [archive evidence](evidence/archive-09.txt).
