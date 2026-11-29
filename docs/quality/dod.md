# Definition of Ready / Definition of Done

Обязательные методологии и уровни риска — `docs/quality/methodologies.md`.
Tier определяется на Planning: T0 — docs/copy без изменения поведения,
T1 — обычная фича, T2 — деньги, authz, PII/адреса, критические переходы
заказов, миграции, платёжные/внешние провайдеры.

**T0:** DoR — ссылки/факты проверяемы, `No spec change`; DoD —
`verify`, prettier/check:public, ревью; a11y обязателен, если UI;
Copywriter review не-автора + `slop-check` + `motif-check` для
пользовательских/публичных текстов.
TDD, e2e, proposal/spec, preview, smoke, rollback и OpenSpec archive не
требуются. Для T0 общий чеклист ниже не применяется, кроме text gate и
display-типографики.

## Definition of Ready (PBI)

PBI можно брать в спринт, если:

- [ ] Есть `proposal.md`: зачем, что меняется, non-goals, метрика.
- [ ] Дельта спеков описывает поведение через `SHALL` + `WHEN/THEN`.
- [ ] Минимум один сценарий на happy path и один на ошибку/край.
- [ ] `design.md` есть, если меняются контракт, схема, authz, деньги, PII.
- [ ] `tasks.md` — чекбоксы, а не проза.
- [ ] `openspec validate <change> --strict` зелёный.
- [ ] PO подтвердил ценность, Architect — границы, QA — проверяемость.
- [ ] Определён Tier (T0/T1/T2) и записан в change/PBI.
- [ ] Для T1/T2 есть исполняемые acceptance-сценарии или план
      red-тестов; для T2 — threat model и contract-план.
- [ ] Для T0 — `No spec change` и проверяемые ссылки/факты.
- [ ] Для T2 определены SLO/логи/метрики и performance-бюджет.
- [ ] Задача не зависит от нерешённого концептуального вопроса.

Если пункт не выполнен — задача не «почти готова», а не готова.

## Definition of Done (инкремент)

PBI Done, только если:

- [ ] T0: `verify` + проверка ссылок/фактов; TDD/e2e/архив не нужны.
- [ ] T1/T2: AC и сценарии пройдены; e2e на главный сценарий.
- [ ] TDD evidence: RED-тест падал по ожидаемой причине, GREEN — прошёл;
      для T1/T2 тест написан до кода, а не после; REFACTOR — тесты зелёные.
- [ ] Unit/integration на изменённую логику; покрытие изменённых строк
      T1 ≥ 80%.
- [ ] Для T2: property-based инварианты и contract-тесты блокируют
      всегда; mutation ≥ 70% changed — после merge Q1.0–Q1.6, до этого
      nightly-отчёт и owner-исключение.
- [ ] Typecheck, lint, build зелёные.
- [ ] Нет новых high/critical уязвимостей; secret scan чист; authz-тесты
      для новых ручек; для T2 threat model обновлён, SAST/Semgrep чист
      (до merge Q1.0–Q1.6 — ручной прогон или owner-исключение).
- [ ] A11y: клавиатура, фокус, labels, контраст; axe чист на изменённых
      страницах.
- [ ] Display-заголовки (H1/H2, hero, CTA-заголовки) прошли
      line-box/скриншоты 320/768/1024/1440, light/dark, 200% page + text zoom:
      нет overflow, висячих предлогов/союзов, widow/orphan; дефисные слова
      целы; число строк — §9; последняя строка ≥ 50% ширины и ≥ 2 слов. Пункт
      действует независимо от Tier — [typography.md](../design/typography.md),
      [toolbox](../design/typography-toolbox.md),
      [skill](../../.opencode/skills/typography/SKILL.md).
- [ ] Тексты: user-facing/публичные тексты прошли Copywriter review,
      `slop-check` и `motif-check`; нет ложных обещаний; глоссарий
      соблюдён; нет слов-подписей из `docs/design/motifs.md`.
- [ ] Perf-бюджет: preview lab LCP < 2500 ms (owner-approved DoD-прокси
      v1) и дельта бандла в бюджете; field p75 — до публичного запуска.
- [ ] Наблюдаемость: логи/метрики/трейсы для нового пути; для T2 —
      SLO/алерт (API p95 < 500 ms, error rate < 1%, availability 99,5%)
      и field RUM, если затронут фронт. До merge Q1.0–Q1.6 alert/RUM —
      именованное owner-исключение; после — входят в T2-гейт, field RUM —
      до публичного запуска.
- [ ] Документация: ADR при решении, runbook при операции, changelog,
      postmortem для P0/P1.
- [ ] OpenSpec: при изменении поведения — `verify-change` пройден,
      change заархивирован, `openspec validate --all --strict` зелёный,
      спека обновлена; при `No spec change` archive не требуется.
- [ ] Откат: feature flag или revert; миграция обратима.
- [ ] Preview задеплоен, smoke пройден.
- [ ] Ревью не-автора, комментарии закрыты.
- [ ] Живая проверка владельца поставлена в очередь, если нужна.

## Что не считается Done

- «Компилируется».
- «Тесты писались, но не запускались».
- «Почти работает, осталось поправить».
- «Проверим на проде».
- «Потом добавим a11y/perf/доки».
- «Тесты зелёные, но написаны после кода» для T1/T2 — нет RED-evidence.
- «Контракт поменяли, contract-тест потом».
- «T2 без threat model/SLO; mutation — вне окна wave 1 без nightly и
  owner-исключения».

## Исключения

Ослабление TDD, тестов, CI, mutation-порога или security-гейта — только
owner-approved, с причиной, сроком и артефактом в PR/ADR. Просроченное
исключение становится P1-долгом.
