# S5-1a-c4 — Copy review: C4 seller acknowledgment and policy rotation

> **VERDICT: APPROVE** · 2026-12-18 · Copywriter (не автор) · P1 0 · P2 0 · P3 0 · base `acb00cf` · head `3444a34` · PR: #167 · change `08-order-lifecycle` (C4) · legal review D5 OPEN, оферта не опубликована.

## Проверено (copy scope)

- **AC-1 — строка `admin.deliver.manual.ackLabel`.** Ключ не изменён; в `packages/i18n/src/resources/ru.ts:485-486` стоит точная согласованная владельцем строка (252 символа, включая `ё` в «соблюдён» и пунктуацию):
  > Подтверждаю: данные о заказе и доставке верны; срок отправки, указанный в условиях продавца, соблюдён; с памяткой о возврате ознакомлен; персональные данные получателя использую только для выполнения этого заказа; права покупателя по ЗоЗПП сохраняются.
  Строка посимвольно совпадает с brief (AC-1), `evidence/ack-label.txt` и тестами (`AdminDeliveryCard.test.tsx` — 2 вхождения, `AdminOrdersPage.test.tsx` — 1). Diff `ru.ts` — только значение, остальные ключи/тексты не тронуты.
- **Смысл и спека.** Покрыты все пункты Seller acknowledgment: данные о заказе/доставке, срок отправки по условиям продавца, памятка о возврате, ПДн только для этого заказа, права покупателя по ЗоЗПП. Продавец говорит от первого лица («ознакомлен», «использую»); «получателя» корректно для заказа, оформленного на другого получателя. Нет ложных обещаний, гарантий возврата, слоганов, канцелярита, давления и юридической оферты; голос Local Hand (деловой, без пафоса). Склонения, падежи и пунктуация верны: «срок … соблюдён», «ознакомлен с памяткой», «права … сохраняются».
- **AC-2 — `SELLER_ACK_POLICY`.** `version` = `2026-12-18-seller-ack`. SHA-256 UTF-8 точно этой строки проверен через `node:crypto`: `20c02673d2fba4f9be35737189e051591ab6a3e9de5896791e279ada17de8ae1` — совпадает с `packages/shared/src/terms-policy.ts:28` и `evidence/09-ack-label-hash.txt` (длина 252). Комментарий честно указывает: owner-approved wording 18.12.2026, hash — SHA-256 согласованной строки, legal review в бэклоге D5, final document/source OPEN, не опубликованная оферта; черновик не выдан за оферту. Старая seller-пара не принимается как новая; `PREVIOUS_SELLER_POLICY_LITERAL` — только historical literal для проверки отклонения, `LEGACY_*` не тронуты; старой строки вне `.scrum` нет.
- **AC-4 — запись в `docs/design/copy-decisions.md`.** Секция «C4 seller acknowledgment — 2026-12-18»: дата 2026-12-18, причина «Owner-approved формулировка владельца 18.12.2026», owner `Copywriter`, статус `applied`, оговорка про legal review D5 и неопубликованную оферту; пара `SELLER_ACK_POLICY` записана с версией и hash.
- **Legal boundary.** Формулировка согласована владельцем; Copywriter не переписывает legal claims. Status `applied` относится к draft-тексту/паре в коде и журнале; публикация оферты и legal review D5 остаются OPEN, что явно зафиксировано в `terms-policy.ts`, `copy-decisions.md` и evidence.

## Checks

| Команда | Exit | Результат |
|---|---:|---|
| `slop-check.sh .scrum/sprints/5/tasks/S5-1a-c4/evidence/ack-label.txt` | 0 | `OK: slop not found` |
| `slop-check.sh packages/i18n/src/resources/ru.ts` | 0 | `OK: slop not found` |
| `slop-check.sh docs/design/copy-decisions.md` | 0 | `OK: slop not found` |
| `motif-check.sh evidence/ack-label.txt packages/i18n/src/resources/ru.ts docs/design/copywriting.md docs/design/content.md` | 0 | `OK: motif not found` |
| `motif-check.sh evidence/ack-label.txt packages/i18n/src/resources/ru.ts` | 0 | `OK: motif not found` |
| `motif-check.sh evidence/ack-label.txt docs/design/copywriting.md docs/design/content.md docs/design/motifs.md` | 0 | `OK: motif not found` |

Диагностическое замечание (не находка): если добавить в корпус `docs/design/copy-decisions.md`, `motif-check.sh` даёт `MOTIF: "памят" уже встречался в 2 предыдущих текстах` (exit 1) — это ложное срабатывание: в корпусе оказываются сама строка в `ru.ts` и её цитата в записи журнала. «Памятка о возврате» — термин owner/legal из спеки, не мотив; по практике аудита 102 `motif-check` идёт по site copy, журнал решений не является site copy. Worker evidence `08-motif-check.txt` (exit 0) воспроизводится на site-copy корпусе.

## Verdict

**APPROVE.** P1/P2/P3 нет. Строка, пара версии/hash, комментарий политики и запись журнала соответствуют owner-approved формулировке, спеке и голосу; текстовых правок не требуется. За пределами copy scope: независимый `pnpm verify` и process-замечание, что ветка содержит коммит `3444a34` при пометке worker «коммит: нет» — на copy-результат не влияет.
