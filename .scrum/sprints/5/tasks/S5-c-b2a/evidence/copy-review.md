# Copy review: S5-c-b2a seller ship

> **Context:** `status: approved` · `updated: 2026-11-30` ·
> `reviewer: Copywriter (non-author)` · `task: S5-c-b2a` ·
> links: [draft](copy-draft.txt) · [report](../report.md) ·
> [copy decisions](../../../../../docs/design/copy-decisions.md)

## Вердикт

**APPROVE** на head `7506f2a`. P1/P2 закрыты: направление «заказ
передан в СДЭК», manual-трек без тавтологии, 409 не дублирует hint,
ship-блок скрыт для `quoted`/`canceled`/`failed`, CDEK только
`created`/`in_transit`/`delivered`. Юридических claim нет.

## Решения

- `admin.ship.cdekNotInTransit` — «Заказ ещё не передан в СДЭК.
  Отметить отправленным можно после того, как СДЭК примет заказ.»
- `admin.ship.error.notInTransit` — «СДЭК ещё не принял заказ. Передайте
  его и повторите позже.»
- `admin.ship.trackHint` — «Укажите сохранённый трек: другой номер не
  подойдёт.»
- `admin.ship.error.trackMismatch` — «Трек не совпадает с сохранённым.
  Укажите номер из доставки.»
- `admin.ship.error.shipmentRequired` — «Сохраните трек или дождитесь,
  пока СДЭК примет заказ.»
- success notice вынесен за `showShip`, виден после `shipped`.
- `slop-check` — 0; `motif-check` — MOTIF нет, REPEAT доменных слов в
  плоском draft, false positive в [motif](motif.txt).

## P3 (follow-up)

- Неверный формат трека (`invalid_request`) даёт generic retry; поле
  prefilled. Кандидат: read-only или маппинг в C-B2b/D4.
- `Text` для PR — этот файл.

## Text для PR

`Text: .scrum/sprints/5/tasks/S5-c-b2a/evidence/copy-review.md` —
Copywriter review S5-c-b2a: APPROVE; направление СДЭК, manual-трек,
409/hint, ship gating; slop 0, motif false-positive documented.
