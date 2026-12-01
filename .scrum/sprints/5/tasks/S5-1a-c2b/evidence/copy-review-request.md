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

Values — `copy-values.txt`. `slop-check` and `motif-check` (corpus
`docs/design`) are clean: `slop.txt`, `motif.txt`.

Draft status: receipt/photo evidence and upload are drafts; private S3,
AV-quarantine, retention and legal review are OPEN. The ack text and
`SELLER_ACK_POLICY` remain a synthetic draft, not an offer. Do not present the
ack as legal protection. `acknowledgment_required` split (buyer ack vs
stale/foreign seller ack) is not changed without a server PBI.
