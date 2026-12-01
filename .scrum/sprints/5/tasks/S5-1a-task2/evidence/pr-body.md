Sprint 5 · **S5-1a Task 2** · `08-order-lifecycle` · **T2**. Серверные политики подтверждений и точный повтор; продолжение серверной основы #129.

- `BUYER_TERMS_POLICY` и `SELLER_ACK_POLICY` — единый источник в `@localhand/shared`; seller deliver больше не принимает buyer-пару из тела, buyer ack сверяется с серверной политикой.
- Buyer ack: несовпадение политики — `409 acknowledgment_required` без записи; точный повтор того же actor/scope/version/hash/returnPolicy возвращает исходный `acknowledgedAt`; legacy-строка той же версии с другим hash не даёт ложный `200`; новая версия создаёт новую строку, старые не меняются; конкурентный повтор не создаёт дубль.
- Seller deliver: seller ack сверяется с отдельной seller-политикой; buyer ack ищется по серверной buyer-паре для трёх scope; сохранённый seller-ack с той же версией и другим hash/actor/returnPolicy даёт `409` под lock до order update; missing/stale — `409`; уже `delivered` — `200` no-op. Task 1 default-deny и порядок state/evidence/ack сохранены; СДЭК/ship/files не затронуты.
- Seller DTO переведён на `BoundedText`: NUL в terms-полях — `400`, не `500`.
- Политики — **draft**, не оферта: legal source/review OPEN, seller hash — явный synthetic placeholder. Gate остаётся `false`; включение — owner/DevSecOps. Миграций и изменений `openspec/specs` нет.

## Гейты

- [Brief](.scrum/sprints/5/tasks/S5-1a-task2/brief.md) · [Report](.scrum/sprints/5/tasks/S5-1a-task2/report.md) · [Evidence](.scrum/sprints/5/tasks/S5-1a-task2/evidence).
- RED `3cd5d8c`/`c09929e`/`a96a268`, review-fix RED `4c44d65` → GREEN `1a34b3c`/`35a2b2b`/`5ce130f`; [summary](.scrum/sprints/5/tasks/S5-1a-task2/evidence/00-summary.md), [fix summary](.scrum/sprints/5/tasks/S5-1a-task2/evidence/16-summary.md).
- Ветка перебазирована на `main` `4213b5e`; итоговый head `d78f51b`, reviewed content `944722e` (дерево code/tests идентично). [Post-rebase verify](.scrum/sprints/5/tasks/S5-1a-task2/evidence/18-postrebase-verify.txt): exit 0 (API 477/477, shared 182/182, web 339/339, strict 11/11). [Fix verify](.scrum/sprints/5/tasks/S5-1a-task2/evidence/17-orchestrator-verify-fix.txt) — exit 0.
- Первый оркестраторский verify поймал pre-existing migration `57P01` flake; targeted и полный повтор — 0, долг S5-8.
- Размер: 801 additions code+tests от `9f8b300` (≤1200). Независимые ревью: [Scrum](.scrum/reviews/131-s5-1a-task2-scrum.md), [security](.scrum/reviews/131-s5-1a-task2-security.md) — APPROVE, P2 закрыт; P3-долги записаны.
- `Doc change:` design 08, threat model L4/L4c/L8, runbook `delivery-manual-confirm`.
- `No text change: серверные политики/тесты; пользовательский текст не менялся.`
- Откат: gate default `false`; политики draft; выключение не отзывает записанные ack и не делает сборку без gate допустимым fallback.
