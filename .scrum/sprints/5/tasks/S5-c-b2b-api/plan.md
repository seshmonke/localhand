# Серверная основа C-B2b — план реализации

> **Для исполнителя:** `subagent-driven-development` + `test-driven-development`;
> шаги отмечаются только с evidence.

**Goal:** test-first отделить серверный срез от отклонённого draft #128.
**Architecture:** deny по умолчанию в API независимо от Web; затем
отдельное подтверждение каждой текущей политики и точный повтор.
**Tech Stack:** Node 26, pnpm 12.23, Fastify, Zod, Drizzle, PostgreSQL 18,
Vitest и OpenSpec.
**Spec:** [дизайн 08](../../../../../openspec/changes/08-order-lifecycle/design.md)
и [дельта](../../../../../openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md);
уточнение до кода — [brief](brief.md), пункт Architect.

## Границы и последовательность

- #128 не мержится; новый код от `5c577ee`. Не переносить реализацию
  #128. Ни миграций, ни Web, ни прод-операций, ни реальных данных.
- Открытые юридические вопросы и track-only не блокируют спецификацию
  default deny, но не закрываются этим срезом.
- До передачи кода: целевые AC сверяет не автор; `openspec validate
  08-order-lifecycle --strict` → 0. Ни один `tasks.md` не закрывается
  по одному лишь частичному срезу.

## Review focus

1. Пропущенная настройка не активирует ручные операции.
2. Отключённый режим не передаёт новую операцию следующему шагу.
3. СДЭК и штатные чтения не зависят от ручного режима.
4. Не смешивать политику файла и политику ручной доставки.
5. Точный повтор возвращает прежнее время и не изменяет историю; защита
   подтверждается на отдельном этапе, не подменяется тестом флага.

## Task 0: контракт и базовая проверка

- [x] Выделить worktree от `5c577ee` без изменений #128.
- [x] `pnpm install --frozen-lockfile` и `pnpm verify` с PG18 `C.utf8`;
  exit 0 в [baseline](evidence/baseline-5c577ee.txt).
- [x] Architect готовит уточнение; независимый reviewer сверяет с 08 и
  с существующей схемой ответов. [R2: REQUEST_CHANGES](evidence/spec-r2-review.md);
  [ревью R3: APPROVE на текст](evidence/spec-r3-review.md), затем
  `openspec validate … --strict` → 0 на [применённом наборе `f9b7db1`](evidence/spec-r3-apply-sm.txt).

## Task 1: конфигурация и policy default deny

**Files:** `apps/api/src/env.test.ts`, `apps/api/src/env.ts`,
`apps/api/src/app.ts`, жизненный цикл маршрутов/сервиса и соответствующие
unit tests; точная раскладка route/facade следует ревью Task 0.

- [x] [Test-only RED](evidence/01-config-red.txt) для `parseEnv` без env-ключа (`false`), `"false"`,
  `"true"` и невалидного значения. Тест должен компилироваться на base;
  команда `pnpm --filter @localhand/api exec vitest run src/env.test.ts`,
  exit 1 по ожидаемому assertion, а не import/окружение.
- [x] [Отдельный test-only RED](evidence/01-config-empty-red.txt)
  пустого значения `""` → строго `false`; та же команда, прежние четыре
  проверки не изменены.
- [x] Добавить ровно одну конфигурацию `MANUAL_DELIVERY_API_ENABLED` по
  принятому контракту; та же команда exit 0.
  [GREEN `6a0f553`](evidence/01-config-green-sm.txt).
- [x] RED для выбранной чистой policy / fake callback: off для новой
  ручной операции, on продолжает в fake callback; сам guard не знает
  СДЭК или replay. [Бриф policy](brief-policy.md); без старого API.
- [x] [Чистый policy GREEN `3ca5177`](evidence/02-policy-green-sm.txt);
  wiring не входит.
- [ ] GREEN: подключить guard в сервер. Защищённый кандидат проверяется
  на обычных синтетических штатных сценариях и отрицательных
  assertions без воспроизведения атаки. Сохранить code/exit и SHA.
  [Бриф подключения](brief-wiring.md).

## Task 2: повторы, T2 и откат

- [ ] Подготовить отдельный точный бриф после Task 1 и ревью policy.
  Инварианты exact/no-op replay и сохранения истории не переносятся в
  Web; draft-ротация работает только от однозначного снимка документа.
- [ ] Contract/property, L4 и runbook, минимальный проверяемый SLO-сигнал;
  независимые ревью и локальный drill до назначения safe image.
- [ ] `pnpm verify` на финальном SHA, новые Gate evidence, размер,
  ссылки на review; никаких исключений сверх выданных.

## Pre-flight

| Срезы | Конфликт | Решение |
|---|---|---|
| 0 → 1 | Семантика `409` и порядок scoped validation зависят от спеки | Только config независим от URI, точный guard после review. |
| 1 → 2 | Shared API code и order lock общие | Выполнять последовательно. Guard не переносит контроль согласий в клиент. |
| 1 сам по себе | Проходящие CDEK/ship проверки не RED | Контроли маркируются как PASS, RED фиксируется только по новому поведению. |
| 2 сам по себе | Неизвестны live digest и юридические версии | Изолированная репетиция и синтетический draft не выдают live-одобрение. |
