Sprint 5 · **S5-1a C2a** · `08-order-lifecycle` · seller manual deliver UI: track + seller ack. Флаг `VITE_SELLER_DELIVER_ACTIONS_ENABLED=false`; сервер/shared/OpenSpec behavior не меняются.

- Manual `shipped` + delivery `seller_reported` + track: read-only трек, sha256 через Web Crypto, seller ack (данные/срок/ПДн/ЗоЗПП, draft), submit disabled без evidence+ack; POST с evidence и `SELLER_ACK_POLICY`; success → refetch order/events/delivery, read-only, focus; 400/409/429 по коду; 409 `acknowledgment_required` объясняет buyer ack без ложного успеха.
- C1 P3 закрыты: 401 → `SessionExpiredState`/«Войти», `created` disabled/hint, keyboard Enter/Space, copy P3 значения.
- Флаг off: секции/запросов нет; CDEK C1 и ship C-B2a не изменены.
- Долги: D4 permanent browser e2e/axe и manual keyboard/focus; copy P3 (`ackHint`/`ready`, split `acknowledgment_required`), `ackTitle` test — C2b; sha256/evidence caveat — legal/threat model. Legal OPEN: seller ack — synthetic draft, не оферта. Флаг только после legal + D4.

## Гейты

- [Brief](../../../../../../.scrum/sprints/5/tasks/S5-1a-c2a/brief.md) · [Report](../../../../../../.scrum/sprints/5/tasks/S5-1a-c2a/report.md) · [Evidence](../../../../../../.scrum/sprints/5/tasks/S5-1a-c2a/evidence).
- RED `ca88101` (12 failed) → GREEN `7159cac` (109/109 targeted, web 363/363); [red](../../../../../../.scrum/sprints/5/tasks/S5-1a-c2a/evidence/red-summary.txt), [green](../../../../../../.scrum/sprints/5/tasks/S5-1a-c2a/evidence/green-targeted.txt).
- [Orchestrator verify](../../../../../../.scrum/sprints/5/tasks/S5-1a-c2a/evidence/verify.txt): exit 0 (web 363, api 477, shared 182, strict 11/11). Axe ad-hoc 12 scans/0 violations — [summary](../../../../../../.scrum/sprints/5/tasks/S5-1a-c2a/evidence/axe-summary.txt); permanent e2e — D4.
- Размер: 536 additions code+tests от `9661b70`. Ревью: [Scrum](../../../../../../.scrum/reviews/135-c2a-scrum.md), [security/a11y](../../../../../../.scrum/reviews/135-c2a-security.md), [Copywriter](../../../../../../.scrum/reviews/135-c2a-copy.md) — APPROVE; merge с флагом off.
- `No doc change: UI-срез реализует существующий 08 C4; контракт/поведение сервера не меняются; task-артефакты в .scrum.`
- `Text:` [Copywriter APPROVE](../../../../../../.scrum/reviews/135-c2a-copy.md); legal OPEN, draft не оферта.
- Откат: флаг default `false`; server gate и files gate отдельно.
