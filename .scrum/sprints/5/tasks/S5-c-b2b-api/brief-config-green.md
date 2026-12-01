# S5-c-b2b-api · конфигурационный GREEN

Исполнять только после фиксации spec-only SHA и повторного strict validate.
Контракт и вход: [R3 review](evidence/spec-r3-review.md),
[план Task 1](plan.md#task-1-конфигурация-и-policy-default-deny),
[config RED](evidence/01-config-empty-red.txt).

- **Цель:** существующий `parseEnv(raw)` возвращает
  `MANUAL_DELIVERY_API_ENABLED` типа boolean. Unset, `""` и `"false"` →
  `false`; `"true"` → `true`; иное непустое значение — ошибка той же
  конфигурационной схемы. Новый ключ не включает функцию сам по себе:
  server wiring — отдельный этап.
- **Owns:** только `apps/api/src/env.ts`, использовать существующий
  `BooleanFlagSchema`; не менять схему механизма, тесты, `app.ts`,
  endpoints, документацию или реальные env. Не переносить код из #128.
- **Гейт:** неизменный `pnpm --filter @localhand/api exec vitest run
  src/env.test.ts` → 0 (52 теста), `pnpm --filter @localhand/api typecheck`
  → 0, `git diff --check` → 0. Записать выходы и SHA, отдельный
  локальный commit только для `env.ts`; не push, не мержить. Это GREEN
  конфигурации, не полный `verify`, не готовность среза.
- **Выход:** read-back, `evidence/01-config-green.txt` и ссылки в report
  и handoff; основное `.scrum/` состояние не править.
- **Стоп:** несовпадение утверждённого SHA, неясный контракт, изменение
  любых результатов сверх этого среза. Никаких API/маршрутов, БД,
  внешней сети, PoC, прод-операций или других агентов.
