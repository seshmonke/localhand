# Runbook: manual evidence storage (08 lifecycle)

## Bucket

- Dedicated private bucket via required `S3_EVIDENCE_BUCKET`; no fallback to
  the public `S3_BUCKET`.
- Public access block ON; bucket policy denies `s3:GetObject`/`s3:ListBucket`
  to anonymous principals. Only presigned URLs are readable.
- CORS: allow `PUT`/`GET` from `WEB_ORIGIN` only; allowed/signed headers
  include `content-type`, `content-length`, `x-amz-content-sha256`,
  `x-amz-checksum-*`.
- IAM: API key needs `s3:PutObject`, `s3:GetObject` (HeadObject is
  authorized by GetObject), `s3:DeleteObject` on
  `arn:aws:s3:::${S3_EVIDENCE_BUCKET}/manual-evidence/*`.
- Keys: `manual-evidence/{orderId}/{uuid}`; no PII. `storage_key`/sha256
  never leave the API.
- Oversized object: API attempts `DeleteObject` and returns 400
  `manual_evidence_invalid`; if delete fails, object remains — log/alert
  and orphan cleanup by runbook, never mark evidence accepted.

## Upload/read

- Presigned PUT TTL 10 min with signed `ContentLength`; API rejects
  object > 10 MiB and deletes it (no orphan).
- Presigned GET TTL 5 min; only after AV `scan-status=clean` metadata.
- `MANUAL_EVIDENCE_FILES_ENABLED=false` is the default until AV/public-access
  controls are verified. Track/handover_code do not require S3.

## AV

- Scanner writes `scan-status` (`pending|clean|infected`) object metadata.
- Infected: delete object + `manual_review`; API never signs infected.
- Owner: DevSecOps/QA, срок — close 08. Scanner implementation is not in
  this PR.

## Live smoke (owner residual)

- Real Selectel bucket smoke (presign PUT/GET, ContentLength enforcement,
  CORS, public access block) is not proven by unit/API tests (fake storage).
- Owner: DevSecOps; артефакт — smoke-лог в `.scrum/sprints/5` до live.
- `S3_ENDPOINT` must be https; http only for localhost outside production.

## Rollback

- Disable `MANUAL_EVIDENCE_FILES_ENABLED`; receipt/photo upload → 409.
- Objects retained per accepted policy —
  `docs/stack/adr/0008-order-lifecycle.md` and
  `docs/stack/runbooks/order-lifecycle-retention.md` (retention/erasure);
  delete via runbook after export.
