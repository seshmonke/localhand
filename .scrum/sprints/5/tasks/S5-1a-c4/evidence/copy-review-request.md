# Copy review request — S5-1a-c4 (C4 seller ack wording)

- Task: S5-1a-c4, change `08-order-lifecycle` (C4).
- Date: 2026-12-18.
- Reviewer artifact: `.scrum/reviews/S5-1a-c4-copy.md` (created by a
  non-author reviewer; not by this worker).
- Owner-approved wording; legal review remains in backlog D5; not a
  published offer.

## Change (value only, key unchanged)

- `packages/i18n/src/resources/ru.ts` — `admin.deliver.manual.ackLabel`.
- Old value: «Подтверждаю: данные о заказе и доставке верны, срок доставки
  соблюдён, персональные данные получателя обрабатываются по закону, права
  покупателя по ЗоЗПП сохраняются.»
- New value (exact, 252 chars):
  «Подтверждаю: данные о заказе и доставке верны; срок отправки,
  указанный в условиях продавца, соблюдён; с памяткой о возврате
  ознакомлен; персональные данные получателя использую только для
  выполнения этого заказа; права покупателя по ЗоЗПП сохраняются.»
- Draft line for checks: `evidence/ack-label.txt`.

## Policy rotation

- `packages/shared/src/terms-policy.ts` — `SELLER_ACK_POLICY`:
  version `2026-12-18-seller-ack`, hash
  `20c02673d2fba4f9be35737189e051591ab6a3e9de5896791e279ada17de8ae1`
  (SHA-256 UTF-8 of the exact string, 252 chars).
- Comment updated: owner-approved wording 2026-12-18; legal review in
  backlog D5; not a published offer.

## Checks prepared by worker

- `evidence/07-slop-check.txt` — `slop-check.sh` on the exact line: exit 0.
- `evidence/08-motif-check.txt` — `motif-check.sh` against site copy
  (`packages/i18n/src/resources/ru.ts`, `docs/design/copywriting.md`,
  `docs/design/content.md`): exit 0.
- `evidence/09-ack-label-hash.txt` — length 252 and SHA-256 match
  `SELLER_ACK_POLICY.hash`, equals `ru.ts` value.
- Decision recorded in `docs/design/copy-decisions.md`
  («C4 seller acknowledgment — 2026-12-18», owner Copywriter, status
  `applied`).

## What reviewer should verify

- Wording matches owner-approved text exactly, including punctuation and
  «ё»; no other `ru.ts` keys/texts changed.
- Voice/terminology per `docs/design/copywriting.md` and `content.md`
  (ЗоЗПП and «памятка о возврате» are owner/legal wording, not a motif).
- No false promise / offer claim: legal review D5 and publication remain
  open.
- `slop-check`/`motif-check` evidence is clean; tests pin the string 1:1.
