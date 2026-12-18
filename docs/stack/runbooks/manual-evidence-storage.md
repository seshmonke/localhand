# Runbook: manual evidence storage (08 lifecycle)

Хранилище private evidence (receipt/photo) для manual delivery.
Контракт — `openspec/changes/archive/2026-12-18-08-order-lifecycle/design.md` и
`openspec/specs/order-lifecycle/spec.md`
(Files gate/AV, Метаданные/preview, Storage/PII/retention);
решение по retention/erasure — `docs/stack/adr/0008-order-lifecycle.md`;
угрозы — `docs/quality/threat-model.md` (08, L4/L8).

## Флаги (default off)

- `MANUAL_EVIDENCE_FILES_ENABLED=false` по умолчанию. Receipt/photo
  upload-url при off возвращает `409 manual_evidence_files_disabled`
  без PUT URL независимо от `MANUAL_DELIVERY_API_ENABLED`.
- `track`/`handover_code` не зависят от files gate и не требуют S3, но
  не обходят manual gate и не отменяют проверку evidence/ack.
- Scoped GET метаданных (`GET /orders/:id/manual-evidence`,
  `GET /seller/orders/:id/manual-evidence`) при files off отдаёт
  неудалённые строки с `previewUrl: null` без обращения к storage;
  без scope — `404 not_found`.

## Bucket

- Dedicated private bucket via required `S3_EVIDENCE_BUCKET`; no fallback to
  the public `S3_BUCKET`.
- Public access block ON; bucket policy denies `s3:GetObject`/`s3:ListBucket`
  to anonymous principals. Only presigned URLs are readable.
- CORS: allow `PUT`/`GET` from `WEB_ORIGIN` only; после переноса кабинета
  продавца на `seller.localhand.store` — также `SELLER_ORIGIN`, оба
  значения точные, без wildcard. Allowed/signed headers include
  `content-type`, `content-length`, `x-amz-content-sha256`,
  `x-amz-checksum-*`.
- IAM: API key needs `s3:PutObject`, `s3:GetObject` (HeadObject is
  authorized by GetObject), `s3:DeleteObject` on
  `arn:aws:s3:::${S3_EVIDENCE_BUCKET}/manual-evidence/*`.
- Keys: `manual-evidence/{orderId}/{uuid}`; no PII. `storage_key`/sha256
  never leave the API.
- Oversized object: API attempts `DeleteObject` and returns 400
  `manual_evidence_invalid`; if delete fails, object remains — log
  `evidence_delete_failed` / alert and orphan cleanup by runbook, never
  mark evidence accepted.

## Upload/read

- Presigned PUT TTL 10 min with signed `ContentLength`; API rejects
  object > 10 MiB and deletes it (no orphan).
- Presigned GET TTL 5 min; only after AV `scan-status=clean` metadata.
- Scoped GET не имеет побочных эффектов: `previewUrl` только для
  допустимого `clean` объекта (content-type/size); `pending`,
  `infected`, отсутствующий или непригодный объект → `previewUrl: null`,
  строка метаданных остаётся; строки с `deleted_at` исключены.
- `MANUAL_EVIDENCE_FILES_ENABLED=false` is the default until AV/public-access
  controls are verified. Track/handover_code do not require S3.

## AV (A2b)

- Внешний сканер пишет object metadata `scan-status`
  (`pending|clean|infected`) и обрабатывает infected (удаление
  объекта/перевод в `manual_review`). Реализация внешнего сканера в
  API/этом change не входит — owner/DevSecOps debt до включения
  `MANUAL_EVIDENCE_FILES_ENABLED` (флаг default `false`).
- При files on manual deliver (`resolveEvidence`) единый контур
  `nextManualEvidenceScanAction`:
  - `clean` (`keep`) — evidence принимается как раньше;
  - `pending` (`quarantine`) — `409 manual_evidence_files_disabled`,
    объект не удаляется, мутаций order/delivery/evidence/ack/events нет;
  - `infected` (`delete_and_manual_review`) — API делает best-effort
    `DeleteObject`, затем `409 manual_evidence_files_disabled` без
    мутаций lifecycle; если удаление не удалось — структурный лог
    `evidence_delete_failed` (`code`, `order_id`, без ключа/PII/hash),
    объект остаётся для ручного разбора.
- `manual_review`: ручной разбор ops по логу `evidence_delete_failed` и
  тикету — проверить объект в bucket, удалить после подтверждения/
  экспорта, зафиксировать факт без ключа/PII и подписанных URL.
- API никогда не подписывает `pending`/`infected` (GET → `previewUrl:
  null`, manual deliver → 409) и не удаляет данные при scoped GET/read.
- Tests: `apps/api/src/orders/order-lifecycle.route.db.test.ts`
  (`A2B-FILES-*`, `MG-PREVIEW-*`, `MG-UPLOAD-*`),
  `manual-evidence.files.test.ts`, `env.test.ts`.

## Live smoke (owner/DevSecOps debt)

- Real Selectel bucket smoke (presign PUT/GET, ContentLength enforcement,
  CORS, public access block) is not proven by unit/API tests (fake storage)
  и в A2b не выполнялся — owner/DevSecOps debt до включения
  `MANUAL_EVIDENCE_FILES_ENABLED`.
- Артефакт — smoke-лог в `.scrum/sprints/5` до live/включения флага.
- `S3_ENDPOINT` must be https; http only for localhost outside production.

## Rollback

- Disable `MANUAL_EVIDENCE_FILES_ENABLED`; receipt/photo upload → 409.
- Objects retained per accepted policy —
  `docs/stack/adr/0008-order-lifecycle.md` and
  `docs/stack/runbooks/order-lifecycle-retention.md` (retention/erasure);
  delete via runbook after export.
