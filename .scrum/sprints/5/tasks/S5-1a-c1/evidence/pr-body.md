Sprint 5 · **S5-1a C1** · `08-order-lifecycle` · seller CDEK deliver UI. Флаг `VITE_SELLER_DELIVER_ACTIONS_ENABLED=false` по умолчанию; сервер, shared и OpenSpec behavior не меняются.

- На `/admin/orders/:id` для `shipped` CDEK-заказа: при delivery `delivered` — «Отметить доставленным», POST `/seller/orders/:id/deliver` без тела; успех → refetch order/events/delivery, read-only, фокус на сообщении. При `created`/`in_transit` — disabled + hint, без запроса.
- 409/429 — сообщение по коду, refetch, состояние не ломается. Ship C-B2a не изменён.
- Флаг UI, не security-граница: включение только после legal (OPEN) и D4 browser e2e. Строки — draft; Copywriter APPROVE, P3-формулировки — C2.
- Долги: 401 `deliverError`/`sessionExpired` и keyboard-тесты — C2; permanent browser e2e/axe — D4 (owner QA, close 08). C1 не закрывает 08 Done.

## Гейты

- [Brief](../../../../../../.scrum/sprints/5/tasks/S5-1a-c1/brief.md) · [Report](../../../../../../.scrum/sprints/5/tasks/S5-1a-c1/report.md) · [Evidence](../../../../../../.scrum/sprints/5/tasks/S5-1a-c1/evidence).
- RED `ee7ca6a` (6 failed / 86 passed) → GREEN `8c968f1` (92/92); [red](../../../../../../.scrum/sprints/5/tasks/S5-1a-c1/evidence/red-summary.txt), [green](../../../../../../.scrum/sprints/5/tasks/S5-1a-c1/evidence/green-targeted.txt).
- [Orchestrator verify](../../../../../../.scrum/sprints/5/tasks/S5-1a-c1/evidence/15-orchestrator-verify.txt): exit 0 (web 346/346, api 477/477, shared 182/182, strict 11/11). Axe on 8/off 4 scans, 0 violations — [summary](../../../../../../.scrum/sprints/5/tasks/S5-1a-c1/evidence/axe-summary.txt); permanent e2e/axe — D4.
- Размер: 399 additions code+tests от `91a8424` (≤400). Ревью: [Scrum](../../../../../../.scrum/reviews/133-c1-scrum.md), [security/a11y](../../../../../../.scrum/reviews/133-c1-security.md), [Copywriter](../../../../../../.scrum/reviews/133-c1-copy.md) — APPROVE; merge с флагом off.
- `No doc change: UI-срез реализует существующий 08 C4; контракт/поведение сервера не меняются; task-артефакты в .scrum.`
- `Text:` [Copywriter APPROVE](../../../../../../.scrum/reviews/133-c1-copy.md); legal OPEN, draft не оферта.
- Откат: флаг default `false`; server gate отдельно.
