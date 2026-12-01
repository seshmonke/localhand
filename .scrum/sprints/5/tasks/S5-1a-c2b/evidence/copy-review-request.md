# Copy review request — S5-1a C2b receipt/photo evidence

Surface: `/admin/orders/:id` → «Завершение доставки», manual delivery
`seller_reported` + track. Flags: `VITE_SELLER_DELIVER_ACTIONS_ENABLED=true`,
`VITE_MANUAL_EVIDENCE_FILES_ENABLED=true` only for this surface; both default
`false`.

New draft keys (files on): `admin.deliver.manual.typeTitle`,
`admin.deliver.manual.type.{track,receipt,photo}`,
`admin.deliver.manual.file.{label,hint,required,type,empty,size,uploading}`,
`admin.deliver.manual.error.{upload,filesDisabled}`.
Changed by C2a P3: `admin.deliver.manual.ackHint` / `ready`.

## After review 137 (P2 applied)

- P2.1: `ready` показывается только при `deliverManualReady`; при
  `deliverAcknowledged && fileEvidenceType && !evidenceFile` — `file.required`,
  иначе `ackHint`. jsdom test проверяет оба состояния и `aria-live`.
- P2.2: `type.receipt` — «Квитанция»; `error.filesDisabled` — «Загрузка
  квитанции или фото недоступна. Выберите трек.».
- P2.3: `file.type` — «Нужен JPEG, PNG или PDF. Выберите другой файл.».
- P2.4: `file.hint` — «JPEG, PNG или PDF, до 10 МБ. Покупатель увидит
  доказательство в заказе.» (без «приватно/безопасно», legal OPEN).

Values — `copy-values.txt`; changed values — `copy-changes-137.txt`.
`slop-check`/`motif-check` по изменённым значениям: exit 0
(`slop-137.txt`, `motif-137.txt`). Полный список даёт `REPEAT «файл»` —
доменный термин (label/hint/один error в состоянии), exception записан в
`motif.txt`.

Draft status: receipt/photo evidence and upload are drafts; private S3,
AV-quarantine, retention and legal review are OPEN. The ack text and
`SELLER_ACK_POLICY` remain a synthetic draft, not an offer. Do not present the
ack as legal protection. `acknowledgment_required` split (buyer ack vs
stale/foreign seller ack) is not changed without a server PBI.

P3 follow-up (not blocking): `file.size` и `error.upload` — вернуть
«Файл больше 10 МБ…» и «Не удалось загрузить файл…» — оставлены на
следующий copy-pass, чтобы не расширять P2-срез.
