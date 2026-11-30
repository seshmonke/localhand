# Copy review: S5-c-b2b seller deliver/evidence/ack

> **Context:** `status: approved (copy only)` · `updated: 2026-12-01` ·
> `reviewer: Copywriter (non-author)` · `task: S5-c-b2b` ·
> links: [draft](copy-draft.txt) · [report](../report.md)

## Вердикт

**APPROVE (copy).** P1/P2 copy закрыты; legal OPEN остаётся отдельно:
seller ack — draft, нужен lawyer, `copy_pending` не снимается.
Ship-blocker (buyer/seller ack versions) исправлен API/shared/spec 08 и
покрыт DB/web тестами.

## Закрыто

- CDEK waiting/ready description; manualWaiting/shipmentRequired не врут
  на `shipped`.
- Отдельные buyer/seller ack version/hash: buyer gate по buyer-полям,
  seller row — seller; API/shared/spec 08 обновлены.
- `ackRequired` split seller/buyer; handover скрыт до PBI; success
  notice вне карточки; track read-only; `aria-required`; NBSP.
- `slop-check` 0; motif — доменные повторы, false positive.

## P2 docs (закрыть до merge)

Report/handoff должны сказать: **API/spec 08 изменены** owner-approved
ship-blocker fix, change 11 не тронут. Не писать «API/spec не тронуты».

## P3

refHint read-only, fileHint/fileSize/fileType/invalid, 320 widow,
motif evidence, handoff size 911, copy-review link, handover PBI.

## Text для PR

`Text: .scrum/sprints/5/tasks/S5-c-b2b/evidence/copy-review.md` —
Copywriter final check S5-c-b2b: APPROVE (copy); P1/P2 copy closed; P3
follow-ups; legal OPEN (памятка/срок, lawyer); buyer-ack ship blocker
fixed with API/web tests; report/handoff P2 API/spec 08 changed.
