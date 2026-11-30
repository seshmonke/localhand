# Copy review: S5-c-a lifecycle UI read path

> **Context:** `status: approved` · `updated: 2026-11-30` ·
> `reviewer: Copywriter (non-author)` · `task: S5-c-a` · `PR: C-A` ·
> links: [report](report.md) · [draft](evidence/copy-draft.txt) ·
> [copy decisions](../../../../docs/design/copy-decisions.md)

## Вердикт

**APPROVE** на head `6dc5691`. P1 (404 истории показывал
«Заказ не найден» внутри загруженного заказа) исправлен; P3
(empty/hint-тесты, report Doc change, motif false-positive)
применены. Значения ключей после `6094164` не менялись.

## Решения

- `delivery.sellerManaged.hint` — «Доставку организует продавец. После
  передачи товара доставку может подтвердить только продавец.»:
  продавец организует и подтверждает доставку, buyer confirm manual не
  обещан, трекинг не обещан.
- `order.lifecycle.empty` — «История появится после отправки заказа.»:
  без внутреннего термина «переход».
- `order.lifecycle.rateLimited` / `payment.read.rateLimited` — называют
  недоступное чтение и действие «Повторить», без «запросов».
- `delivery.status.sellerReported` — «Продавец сообщил об отправке» с
  NBSP; не «В пути»/«Доставлено».
- Hint только для manual `manual`/`seller_reported`; canceled/failed/
  delivered — без hint.
- `slop-check` — 0; `motif-check` — false-positive «врем»
  («временно» — состояние, не мотив), зафиксирован в
  [motif evidence](evidence/motif.txt).

## Text для PR

`Text: .scrum/sprints/5/tasks/S5-c-a/copy-review.md` — Copywriter review
S5-c-a (не-автор), 30.11.2026: APPROVE; P1 404 fixed; P3 empty/hint
tests, report Doc change, motif false-positive documented; slop-check 0;
motif-check — false-positive «врем»; copy decisions:
`docs/design/copy-decisions.md` § C-A lifecycle read.
