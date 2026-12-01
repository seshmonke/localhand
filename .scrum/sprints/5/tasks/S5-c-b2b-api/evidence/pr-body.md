Sprint 5 · **S5-c-b2b-api** · `08-order-lifecycle` · **T2**. Серверный срез C-B2b: безопасная основа для последующего UI, отдельно от черновика #128.

- Новый `MANUAL_DELIVERY_API_ENABLED` по умолчанию `false`: unset, пустая строка и `"false"` дают выключенный режим, только строгое `"true"` — включённый, иное непустое значение не проходит валидацию. Тело запроса режим не задаёт.
- Buyer `POST /orders/:id/acknowledge` при выключенном режиме отвечает `409 manual_delivery_disabled` после scoped lookup и до транзакции. Новый seller manual deliver — под существующим lock после проверок `shipped`/`seller_reported`/трека и до evidence/ack/storage. Уже `delivered` остаётся `200` no-op; СДЭК, ship и чтения не зависят от режима. Файловый гейт остаётся отдельным.
- Change 08 дополнен нормами default-deny, приоритетом ответов и картой проверок; `openspec/specs/` не тронут, change 11 не тронут.
- Флаги UI и файлов остаются выключенными; релиз ручной доставки не согласован. Это не закрывает Task 2 (re-ack/ротация, полный T2 и browser e2e) и остальные гейты 08.

## Гейты

- [Brief](.scrum/sprints/5/tasks/S5-c-b2b-api/brief-wiring.md) · [План](.scrum/sprints/5/tasks/S5-c-b2b-api/plan.md) · [Evidence](.scrum/sprints/5/tasks/S5-c-b2b-api/evidence).
- Test-first: config RED `91f0321` / GREEN `6a0f553`; pure guard RED `aee9955` / GREEN `3ca5177`; wire RED `cc56579`; P3 strict-guard RED `82d4844` / GREEN `9edfa1a`; property retrospective на шве `bb6a8af` — [evidence](.scrum/sprints/5/tasks/S5-c-b2b-api/evidence/05-p3-hardening.txt).
- [Orchestrator verify](.scrum/sprints/5/tasks/S5-c-b2b-api/evidence/06-final-verify.txt): `pnpm verify` на изолированной PostgreSQL 18 `C.utf8`; strict `08` и `--all`; итог на финальном head.
- Размер: 334 additions code+tests от `5c577ee` (≤ 1200); docs/evidence вне подсчёта.
- Независимые ревью: `.scrum/reviews/129-c-b2b-api-scrum.md`, `.scrum/reviews/129-c-b2b-api-security.md`.
- `Doc change:` дельта, дизайн и задачи активного 08; threat model и runbook.
- `No text change: внутренние API/конфигурация и тесты; пользовательских текстов нет.`
- Откат: режим по умолчанию `false`; выключение флага не откатывает записанные ack/evidence/delivered и не делает сборку без серверного гейта допустимым fallback. Scope-lost контроль открыт как долг D2 в tasks.md B5c.
