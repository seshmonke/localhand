# Security/a11y review — PR #122 (08 lifecycle B2: manual evidence/ack/S3)

> **Context:** `status: approved` · `updated: 2026-11-30` ·
> `reviewer: scrum-security-reviewer` (independent, не автор) ·
> `sprint: 5` · `task: S5-1a-b2` · `change: 08-order-lifecycle` · `tier: T2` ·
> `PR: #122` · `head: task/S5-1a-b2-api @ 5188987` ·
> `base: main @ 0da8b62` ·
> links: [brief](../sprints/5/tasks/S5-1a-b2/brief.md) ·
> [report](../sprints/5/tasks/S5-1a-b2/report.md) ·
> [handoff](../sprints/5/tasks/S5-1a-b2/handoff.md) ·
> [evidence](../sprints/5/tasks/S5-1a-b2/evidence/) ·
> [threat model](../../docs/quality/threat-model.md) ·
> [spec](../../openspec/specs/order-lifecycle/spec.md) ·
> [design](../../openspec/changes/archive/2026-12-18-08-order-lifecycle/design.md) ·
> [ADR 0001](../../docs/stack/adr/0001-stack.md)

## Re-review 4 (head `5188987`): APPROVE

P0 — 0, P1 — 0, **P2 — 0**. P3-1/P3-5/P3-2 закрыты, P3-3
(delete catch + log) закрыт. Новых P0/P1/P2 нет. Финальный
security-вердикт — **APPROVE**.

### Закрытие P3-3 (delete failure)

- `resolveEvidence`: invalid content-type/size и oversized → delete;
  ошибка delete ловится (`service.ts:203-207`), ответ 400
  `manual_evidence_invalid`, состояние/заказ не меняются.
- `reject`: при `deleteFailed` пишет
  `{ code: "evidence_delete_failed", order_id }` (`route.ts:121-123`).
  **Нет `storageKey`/`evidenceRef`/track/phone/address/body**, только
  внутренний `order_id` и код. Основной reject-лог — прежний whitelist
  `order_id/from/to/actor_role/code` (`route.ts:124-133`); ответ —
  только `{error: failure.code}`.
- Итог: P3-3 закрыт; остаточное только «нет отдельного automated
  assertion на delete-failure log» — P3 coverage, не security.

### Подтверждение остальных закрытий

- **P3-1 buyer body:** `z.strictObject({})` + array guard
  (`route.ts:75,168`), test `[]/0/false` → 400 (`route.db.test.ts:857-867`).
- **P3-5 dedicated bucket:** `s3Ready` требует
  `S3_EVIDENCE_BUCKET !== S3_BUCKET` (`env.ts:158-171`); env-test
  `env.test.ts:36-53`; fallback убран.
- **P3-2 IAM:** runbook `s3:GetObject` (HeadObject) + `s3:DeleteObject`
  (`manual-evidence-storage.md:12-14`).
- **Upload TTL:** assertion `X-Amz-Expires=600` восстановлен
  (`manual-evidence.storage.test.ts:18`); read 300; probe 600/300.
- **Read 200:** assertion восстановлен (`route.db.test.ts:705-706`).
- **Size:** 1198 additions (`apps packages`), в лимите; 2 строки запаса.

### Остаточные P3 (не блокируют)

1. **Delete-failure log test coverage.** Код полей корректен, но
   automated assertion на `{code, order_id}` и отсутствие key/PII нет;
   добавить fake-storage delete-throw + `app.log.warn` spy.
2. **Upload residual.** `paid/shipped` CDEK и `paid` без delivery всё
   ещё могут получить upload URL; нет per-order quota/cleanup — orphan/cost.
3. **virtual-hosted/live.** Storage-test использует `forcePathStyle: true`;
   default `.env.example` false; Selectel virtual-hosted + CORS + DeleteObject
   не проверены live — owner/DevSecOps.
4. **Accepted residual:** `evidenceSha256` client claim, `evidenceRef` не
   хранится, AV TOCTOU/reusable PUT, S3 head/delete внутри DB-tx, rate
   in-memory/metrics/self-purchase, legal/retention OPEN; a11y N/A (UI нет),
   prompt injection N/A (LLM нет).
5. **Size 1198:** 2 строки до 1200; следующая правка — split/owner
   exception, process.

### Команды и exit (clean head `5188987`)

| Команда | Exit | Результат |
|---|---:|---|
| `pnpm install --frozen-lockfile --offline` | 0 | lockfile policy pass |
| `pnpm --filter shared build` + i18n build | 0 | built |
| targeted lifecycle + storage + env | 0 | 3 files / 67 tests |
| `DATABASE_URL_TEST=…/localhand_test pnpm verify` | 0 | api 442, shared 171, web 287, i18n 4; openspec 11/11; public 1188 |
| `pnpm --filter @localhand/api test` | 0 | 50 files / 442 tests |
| `pnpm audit --prod` | 0 | no known vulnerabilities |
| `pnpm check:public` | 0 | 1188 files, no secrets/PII |
| `git diff --check main...HEAD` | 0 | clean |
| presign probe | 0 | PUT 600, GET 300, `content-length;host`, no crc32 |
| size (`apps packages`) | — | 1198 additions |
| `gh pr view 122` | 0 | head `5188987`, MERGEABLE |
| `gh pr checks 122` | 1 | `verify` pass; `review-gate` fail ожидаемо |

> Clean detached `<worktree>`, head `5188987`;
> no UI/specs/11. P3-3 log проверен по коду; ответ не содержит
> `deleteFailed` или ключ.

### Эскалация

Активной P0/P1/P2-уязвимости нет. **APPROVE** по security.
P3-1/P3-5/P3-2/P3-3 закрыты; P3-1 (delete-log test coverage) — до
merge/owner, P3-2/P3-3 (upload/live) — DevSecOps/owner до live.

---

## История: re-review 3 (head `d3cec49`): APPROVE

P0 — 0, P1 — 0, **P2 — 0**. P3-1/P3-5/P3-2 закрыты; P3-3
(catch) закрыт, log/alert остаётся P3. Новых P0/P1/P2 нет.
Финальный security-вердикт — **APPROVE**.

### Закрытие P3-1/P3-5/P3-2/P3-3

| Пункт | Статус | Доказательство |
|---|---|---|
| P3-1 buyer body | **закрыт** | `isEmptyBody = z.strictObject({}).safeParse(body ?? {}).success` + `Array.isArray` (`route.ts:75,168`); test `[]`/`0`/`false` → 400 (`route.db.test.ts:857-867`). |
| P3-5 dedicated bucket | **закрыт** | `s3Ready` требует `S3_EVIDENCE_BUCKET` и `!== S3_BUCKET` (`env.ts:158-171`); env-test `env.test.ts:36-53`; `resolveEvidenceStorageSettings` без fallback (`env.ts:537-551`); `.env.example` no fallback. |
| P3-2 IAM HeadObject | **закрыт** | runbook: `s3:GetObject` авторизует HeadObject, `s3:DeleteObject` (`manual-evidence-storage.md:12-14`). |
| P3-3 delete catch | **закрыт частично** | invalid content-type/size и oversized объединены; `storage.delete(...).catch(() => undefined)` (`service.ts:197-203`); 400. Но log/alert на delete failure нет — P3 ниже. |
| Size | **в лимите** | `git diff --numstat main...d3cec49 -- apps packages` = **1195** additions; report/size.txt 1195. |

### Остаточные P3 (не блокируют)

1. **Upload TTL 600 test removed.** `manual-evidence.storage.test.ts` теперь
   проверяет read TTL 300 и path-style, но не `X-Amz-Expires=600` для
   upload; report при этом заявляет «TTL 600/300». Код/проба дают 600
   (`MANUAL_EVIDENCE_UPLOAD_TTL_SECONDS`), но тест-покрытие откатилось —
   вернуть assertion или исправить report.
2. **Delete failure log/alert.** `.catch(() => undefined)` (`service.ts:202`)
   глотает ошибку; runbook обещает log/alert и orphan cleanup. Добавить
   `request.log`/metric/counter или зафиксировать ops-only.
3. **Upload residual.** `paid/shipped` CDEK и `paid` без delivery всё ещё
   могут получить upload URL; нет per-order quota/cleanup — orphan/cost.
4. **virtual-hosted/live.** Storage-test использует `forcePathStyle: true`;
   default `.env.example` false; Selectel virtual-hosted + CORS + DeleteObject
   не проверены live — owner/DevSecOps.
5. **Accepted residual:** `evidenceSha256` client claim, `evidenceRef` не
   хранится, AV TOCTOU/reusable PUT, S3 head/delete внутри DB-tx, rate
   in-memory/metrics/self-purchase, legal/retention OPEN; a11y N/A (UI нет),
   prompt injection N/A (LLM нет).
6. **Size 1195:** в пределах 1200 (5 строк запаса); следующая правка —
   split/owner exception, process.

### Команды и exit (clean head `d3cec49`)

| Команда | Exit | Результат |
|---|---:|---|
| `pnpm install --frozen-lockfile --offline` | 0 | lockfile policy pass |
| `pnpm --filter shared build` + i18n build | 0 | built |
| targeted lifecycle + storage + env | 0 | 3 files / 67 tests |
| `DATABASE_URL_TEST=…/localhand_test pnpm verify` | 0 | api 442, shared 171, web 287, i18n 4; openspec 11/11; public 1188 |
| `pnpm --filter @localhand/api test` | 0 | 50 files / 442 tests |
| `pnpm audit --prod` | 0 | no known vulnerabilities |
| `pnpm check:public` | 0 | 1188 files, no secrets/PII |
| `git diff --check main...HEAD` | 0 | clean |
| presign probe | 0 | PUT 600, GET 300, `content-length;host`, no crc32 |
| size (`apps packages`) | — | 1195 additions |
| `gh pr view 122` | 0 | head `d3cec49`, MERGEABLE |
| `gh pr checks 122` | 1 | `verify` pass; `review-gate` fail ожидаемо |

> Clean detached `<worktree>`, head `d3cec49`;
> shared/i18n build перед targeted. No UI/specs/11.

### Эскалация

Активной P0/P1/P2-уязвимости нет. **APPROVE** по security.
P3-1/P3-5/P3-2 закрыты; P3-3 catch закрыт, log/alert и upload TTL
test — P3 до merge/owner; P3-3/P3-4/P3-5 — DevSecOps/owner до live.

---

## История: re-review 2 (head `a9397b6`): APPROVE

P0 — 0, P1 — 0, **P2 — 0**. P3-1/P3-4/P3-5 закрыты;
новых P0/P1/P2 нет. Финальный security-вердикт — **APPROVE**.
Остаточные P3 ниже; ни один не даёт authz/status/PII/secret обхода.

### Закрытие P3-1/P3-4/P3-5

| Пункт | Статус | Доказательство |
|---|---|---|
| P3-1 bucket fallback | **закрыт** | `parseEnv` требует `S3_EVIDENCE_BUCKET` при `MANUAL_EVIDENCE_FILES_ENABLED=true` (`env.ts:146-170`); `resolveEvidenceStorageSettings` больше не fallback-ит на `S3_BUCKET` (`env.ts:537-551`); env-test `env.test.ts:36-53`; `.env.example:71-76` «no fallback». |
| P3-4 oversized error | **закрыт** | oversized `DeleteObject` → 400 `manual_evidence_invalid` (`service.ts:204-210`); test `route.db.test.ts:604-606`; delete failure caught (object remains, runbook). |
| P3-5 upload state | **закрыт** | upload только `paid/shipped` и delivery не `canceled/failed` (`service.ts:591-595`); test blocked `new|payment_pending|delivered|canceled|failed` (`route.db.test.ts:657-671`). |
| P3-3 IAM/delete/orphan | **закрыт как residual** | runbook IAM `s3:DeleteObject`, delete-error/orphan cleanup (`manual-evidence-storage.md:12-18`); код oversized catch. P3 ниже: invalid-content delete не catch/no log; `s3:HeadObject` — не IAM action. |
| P3-2 forcePathStyle/TTL | **закрыт как config test** | storage-test: path-style path, PUT 600 s, GET 300 s, `content-length` signed (`manual-evidence.storage.test.ts`); virtual-hosted Selectel — live owner. |
| P3-9 preview localhost dev | **закрыт** | `createManualEvidenceReadSchema(env.NODE_ENV)` (`order.ts:151-166`), route env-aware (`route.ts:283-286`); development localhost true / production false test (`order.test.ts:375-384`). |
| P3-10 size | **закрыт** | `git diff --numstat main...a9397b6 -- apps packages` = **1200** additions; report/size.txt 1200; лимит ровно, без запаса. |

### Остаточные P3 (не блокируют)

1. **Buyer deliver body regression.** `route.ts:167` заменил `isEmptyBody`
   на `request.body && Object.keys(...).length > 0`: `[]`, `0`, `""`,
   `false`, `5`, `true` проходят как «пустое тело» (проба: accepted), хотя
   B1 strict-body AC их отклонял. Состояние/статус не обходится (тело не
   используется), но это P3-регрессия валидации: вернуть проверку
   `typeof === "object" && !Array.isArray` и тест `[]`/`0`/`""`.
2. **Runbook IAM `s3:HeadObject`.** `manual-evidence-storage.md:12` содержит
   `s3:HeadObject`; в AWS S3 `HeadObject` авторизуется `s3:GetObject` —
   такого IAM action нет. Policy может быть отклонена/игнорирована;
   заменить на `s3:GetObject`, проверить policy на Selectel.
3. **Delete error handling.** Для invalid content-type/`size<=0`
   `storage.delete` не обёрнут (`service.ts:201`): ошибка delete → 500,
   объект остаётся. Для oversized catch есть, но без лога/метрики;
   runbook обещает log/alert. Добавить log/metric или зафиксировать ops-only.
4. **Upload residual.** `paid/shipped` CDEK/`paid` без delivery всё ещё
   может получить upload URL; нет per-order quota/cleanup. Orphan/cost,
   P3; отдельный lifecycle cleanup.
5. **`S3_EVIDENCE_BUCKET` может совпадать с `S3_BUCKET`.** Startup
   проверяет только наличие, не «отдельный private»; добавить fail/warn
   при равенстве или явный owner exception.
6. **virtual-hosted/live.** Storage-test использует `forcePathStyle: true`;
   default `.env.example` false; Selectel virtual-hosted + CORS + DeleteObject
   не проверены live — owner/DevSecOps.
7. **Accepted residual:** `evidenceSha256` client claim, `evidenceRef` не
   хранится, AV TOCTOU/reusable PUT, S3 head/delete внутри DB-tx, rate
   in-memory/metrics/self-purchase, legal/retention OPEN; a11y N/A (UI нет),
   prompt injection N/A (LLM нет).
8. **Size 1200 ровно:** следующая правка требует split/owner exception;
   это process, не security.

### Команды и exit (clean head `a9397b6`)

| Команда | Exit | Результат |
|---|---:|---|
| `pnpm install --frozen-lockfile --offline` | 0 | lockfile policy pass |
| `pnpm --filter shared build` + i18n build | 0 | shared/i18n built |
| targeted lifecycle + storage + env | 0 | 3 files / 67 tests |
| `DATABASE_URL_TEST=…/localhand_test pnpm verify` | 0 | api 442, shared 171, web 287, i18n 4; openspec 11/11; public 1188 |
| `pnpm --filter @localhand/api test` | 0 | 50 files / 442 tests |
| `pnpm audit --prod` | 0 | no known vulnerabilities |
| `pnpm check:public` | 0 | 1188 files, no secrets/PII |
| `git diff --check main...HEAD` | 0 | clean |
| size (`apps packages`) | — | 1200 additions (limit) |
| `gh pr view 122` | 0 | head `a9397b6`, base `0da8b62`, MERGEABLE |
| `gh pr checks 122` | 1 | `verify` pass; `review-gate` fail ожидаемо |

> Проверено в clean detached `<worktree>`;
> shared/i18n build перед targeted. Dirty shared worktree не использовался.

### Эскалация

Активной P0/P1/P2-уязвимости нет. **APPROVE** по security. P3-1/P3-4/P3-5
закрыты; P3-1 (buyer body), P3-2 (IAM `s3:HeadObject`), P3-3 (delete log) —
до merge/owner решения; P3-4/P3-5/P3-6 — DevSecOps/owner до live; остальные —
accepted residual.

---

## История: re-review (head `354b4d7`): APPROVE

P0 — 0, P1 — 0, **P2 — 0**; P3 — 10 + accepted residual (из них 3 process/owner).
P2-1 закрыт кодом и тестами; P2-2 закрыт как честный owner-residual
(dedicated bucket/runbook/AV external/live smoke/flag false). Новых
P0/P1/P2 нет. Активной уязвимости в default-конфигурации нет:
`MANUAL_EVIDENCE_FILES_ENABLED=false`, files выключены; track/handover
работают fail-closed.

### Закрытие P2/P3

| Пункт | Статус | Доказательство |
|---|---|---|
| P2-1 presigned size | **закрыт** | `createUploadUrl(key, contentType, sizeBytes)` (`manual-evidence.storage.ts:56-65`), сервис передаёт `input.sizeBytes` (`order-lifecycle.service.ts:612`); `PutObjectCommand.ContentLength`; unit-test `manual-evidence.storage.test.ts`; probe: `X-Amz-SignedHeaders=content-length;host`, `X-Amz-Expires=600`, no crc32. Oversized object удаляется + 409 (`service.ts:213-215`; route test `:587-602`). |
| P2-2 private bucket/AV | **закрыт как residual** | `S3_EVIDENCE_BUCKET` (`env.ts:98,527`), `.env.example:70-80`, runbook `docs/stack/runbooks/manual-evidence-storage.md` (public-access-block, anonymous deny, CORS, AV external, live smoke owner), threat model API↔S3 (`threat-model.md:244-250`), flag default false. Live smoke/AV/scanner остаются owner/DevSecOps/QA до live. |
| P3 storageKey `..` | **закрыт** | `ManualEvidenceStorageKeySchema.safeParse` перед prefix (`service.ts:188-193`); contract `order.test.ts:285-315`; test foreign key 400 (`route.db.test.ts:568-574`). |
| P3 buyer manual_delivery ack | **закрыт** | `BuyerAckScopeSchema` (`order.ts:180-188`), `AcknowledgeOrderBodySchema.scope` (`:209-217`); test 400 (`route.db.test.ts:529-539`); contract test. |
| P3 terms hash | **закрыт** | `hasBuyerAcknowledged` сверяет `termsVersion` + `termsHash` (`service.ts:149-153`); wrongHash 409 (`route.db.test.ts:575-580`). |
| P3 read content-type/size | **закрыт** | `readable` проверяет scanStatus + content-type + size (`service.ts:655-660`); text/html → null (`route.db.test.ts:749-763`). |
| P3 https/TTL | **закрыт для prod** | `previewUrl` https-only (`order.ts:155-159`), `S3_ENDPOINT` https-only (`env.ts:146-158`), TTL 300 (`storage.ts:13`, `.env.example:82`); dev localhost read — P3 ниже. |
| P3 upload after delivered | **закрыт** | `order.status=delivered`/delivery canceled/failed → 409 (`service.ts:596-601`); test (`route.db.test.ts:671-679`). |
| P3 checksum | **закрыт** | `requestChecksumCalculation: "WHEN_REQUIRED"` (`storage.ts:48`); probe no `x-amz-checksum-crc32`; unit-test. |
| P3 invalid UTF-8 cookie | **закрыт** | test `\xff\xfe` → 401 (`route.db.test.ts:856-858`); не 500/429. |
| P3 non-concurrent DB tests | **закрыт** | `sequence: { concurrent: false }` (`vitest.config.ts`); targeted 20/20; full 442/442. |

### Остаточные P3 (не блокируют)

1. **S3_EVIDENCE_BUCKET fallback.** `env.ts:527` берёт `S3_EVIDENCE_BUCKET ?? S3_BUCKET`;
   в `.env.example:75-76` evidence-bucket пустой. Files-enabled deploy без
   `S3_EVIDENCE_BUCKET` молча использует `S3_BUCKET` (media). Добавить
   startup fail/warn при `MANUAL_EVIDENCE_FILES_ENABLED=true` и
   не-выделенном bucket; runbook уже требует dedicated.
2. **`S3_FORCE_PATH_STYLE=false` + live smoke.** Default изменён с
   hardcoded `true` на `false` (`env.ts:99,537`, `.env.example:80`);
   virtual-hosted DNS wildcard Selectel резолвится, но presign PUT/GET/CORS
   не проверены live. Owner/DevSecOps; при 4xx — `true`.
3. **DeleteObject IAM/ошибки.** `storage.delete` (`storage.ts:91-93`)
   требует `s3:DeleteObject`; в runbook IAM не описан. Если delete
   упадёт, deliver → 500, объект остаётся; oversized cleanup не
   гарантирован. Добавить IAM/error-handling в runbook.
4. **Oversized error code.** Код отдаёт 409 `manual_evidence_files_disabled`
   (`service.ts:213-215`; test `:595-600`), а spec errors table для
   size/content-type — 400 `manual_evidence_invalid`. Согласовать
   код/spec/тест; не security.
5. **Upload всё ещё разрешён для paid/new/CDEK.** Блокируются только
   delivered/canceled/failed (`service.ts:596-601`); продавец может
   наделать orphan-объектов до ship/на CDEK. P3 abuse/cost; квота/cleanup
   или требование shipped+manual.
6. **`evidenceSha256` — client claim.** Проверяется только формат
   (`service.ts:175-176`), S3 checksum не сверяется. Threat model L4
   принимает false evidence/legal residual; зафиксировать явно.
7. **`evidenceRef` не хранится.** Для handover_code остаётся только
   `storage_key`/sha256; report/handoff уже называют это accepted
   residual. Owner/legal; store hash/ref при необходимости dispute.
8. **AV TOCTOU/reusable PUT.** PUT URL многоразовый до 10 мин;
   `head` clean → signed GET не пиннит VersionId/ETag. Узкое окно, но
   AV-контур не атомарен; version pin/clean-copy/one-time PUT.
9. **Read DTO production-strict в dev.** `previewUrl` использует
   `isAllowedPresignedUploadUrl(..., "production")` (`order.ts:155-159`),
   поэтому `http://localhost` S3 в development даст 500 на read, хотя
   upload schema localhost разрешает. P3 dev config; env-aware read schema
   или fake https.
10. **Size evidence.** Заявлено 1186, фактически
    `git diff --numstat main...354b4d7 -- apps packages` = **1204**
    additions (1202 TS); policy ≤1200, т.е. +4. Это process P3, не
    security: исправить evidence и либо trim, либо owner exception.
11. **Accepted residual:** in-memory rate/401 без лимита/metrics/self-purchase
    (threat model L10/D1); a11y N/A (UI нет); prompt injection N/A (LLM
    нет); legal/retention/A7a OPEN.

### Команды и exit (clean head `354b4d7`)

| Команда / проверка | Exit | Результат |
|---|---:|---|
| `pnpm install --frozen-lockfile --offline` | 0 | lockfile policy pass |
| `pnpm --filter @localhand/shared build` + i18n build | 0 | needed before targeted tests |
| `DATABASE_URL_TEST=…/localhand_test pnpm verify` | 0 | api 442, shared 171, web 287, i18n 4; openspec 11/11; public 1188 |
| targeted lifecycle + storage | 0 | 20/20 (2 files) |
| `pnpm --filter @localhand/api test` | 0 | 50 files / 442 tests |
| `pnpm audit --prod` | 0 | no known vulnerabilities |
| `pnpm check:public` | 0 | 1188 tracked files, no secrets/PII |
| `git diff --check main...HEAD` | 0 | clean |
| presign probe | 0 | `content-length;host`, 600 s, no crc32 |
| `gh pr view 122` | 0 | head `354b4d7`, base `0da8b62`, MERGEABLE |
| `gh pr checks 122` | 1 | `verify` pass; `review-gate` fail (ожидаемо до review) |

> Targeted-run без сборки `@localhand/shared` сначала дал 1 fail
> (`manual_delivery` 200 вместо 400) из-за stale `dist`; после
> `shared build` — 20/20. Это не дефект PR, но evidence должен
> запускаться после build (`verify` это делает).
>
> Dirty shared worktree не использовался для финальных прогонов;
> clean detached `354b4d7`.

### Эскалация

Активной P0/P1/P2-уязвимости нет. **APPROVE** по security. P3-1/P3-10
(size evidence) — оркестратору/owner до merge; P3-2/P3-3/P3-8 —
DevSecOps/QA до live/close 08; остальные — accepted residual.

---

## История: первичное review (head `88d7209`): REQUEST_CHANGES

P0 — 0, P1 — 0, **P2 — 2**, P3 — 10. Активной уязвимости в
дефолтной конфигурации нет: `MANUAL_EVIDENCE_FILES_ENABLED=false`,
S3 не обязателен, track/handover работают. При включении receipt/photo
P2-1/P2-2 становятся практическими; до этого code fix P2-1 и
доказательство/owner-фиксация P2-2.

- **P2-1 (code, блокирует merge по политике T2):** presigned upload URL
  не привязан к размеру; `sizeBytes` из запроса не передаётся в S3.
- **P2-2 (release gate, не закрывается кодом PR):** приватность bucket
  и AV-контур не доказаны; `.env.example` использует общий
  `localhand-media`, live smoke/anon-GET/AV scanner отсутствуют.
- **P3:** 10 пунктов ниже (валидация `..`, buyer scope, sha/terms,
  read-revalidation, https read URL, env drift, upload any-state,
  SDK checksum, test flake, AV TOCTOU) + accepted residuals.

Не эскалирую как P0/P1: в default-конфигурации files выключены, IDOR/
authz/status confusion не найдены. P2 — в этот артефакт оркестратору.

---

## P2

### P2-1 — presigned PUT не ограничивает размер и не привязывает content-type

**Где.**
- `ManualEvidenceUploadRequestSchema` требует `sizeBytes` ≤ 10 MiB
  (`packages/shared/src/contracts/order.ts:219-225`).
- Route передаёт `input` в сервис (`apps/api/src/orders/order-lifecycle.route.ts:279-285`).
- Сервис передаёт в storage только `contentType`
  (`apps/api/src/orders/order-lifecycle.service.ts:633`):
  `storage.createUploadUrl(storageKey, input.contentType)`.
- Storage подписывает `PutObjectCommand({ Bucket, Key, ContentType })`
  (`apps/api/src/orders/manual-evidence.storage.ts:56-61`) — **без
  `ContentLength` и без `ChecksumSHA256`**.

**Доказательство.** Presign-проба на SDK 3.1178.0 (локально, без сети):
URL содержит `X-Amz-Expires=600`, `X-Amz-SignedHeaders=host`; `Content-Length`
и `content-type` не подписаны; `sizeBytes` из тела нигде не используется.
Deliver-time `head` проверяет `sizeBytes <= 10 MiB`
(`order-lifecycle.service.ts:220-226`), но объект уже загружен и не
удаляется; retention/cleanup — A7a OPEN (report/handoff). Auth seller
может запросить 30 URL/мин (`route.ts:139`).

**Эффект.** Аутентифицированный продавец может загрузить объект
произвольного размера (single PUT S3 — до 5 GiB) в private bucket:
стоимость хранения/трафик, квоты, orphans. Content-type тоже фактически
выбирает клиент; deliver отклонит недопустимый type, но только после
загрузки. Это abuse/cost-вектор, не обход статуса.

**Действие.** Расширить `EvidenceStorage.createUploadUrl(key,
contentType, sizeBytes)`; в `PutObjectCommand` добавить
`ContentLength: sizeBytes` (и, желательно, `ChecksumSHA256`), чтобы S3
отклонял несоответствие. Тест: fake storage получает size; presigned
upload с другим размером → 4xx; негабаритный объект не остаётся.
Добавить bucket lifecycle/orphan cleanup или per-order quota.

### P2-2 — private bucket + AV runtime не доказаны; общий media bucket

**Где.** Spec/design требуют private S3 bucket и AV/quarantine
(`openspec/.../design.md`, spec «Storage/PII/retention», «Files gate/AV»).
Код комментирует «private bucket» (`manual-evidence.storage.ts:22`), но
использует один общий `S3_BUCKET` (`apps/api/src/env.ts:95-99`), а
`.env.example:69-74` задаёт `S3_BUCKET=localhand-media` — тот же bucket,
что «Фото товаров, цифровые файлы, бэкапы» (`docs/stack/hosting.md:10`).
В PR нет IaC/bucket policy/public-access-block, нет доказательства
anonymous GET 403, нет live smoke; AV scanner внешний, delete/
manual_review и runbook в PR отсутствуют (report это честно фиксирует).

**Эффект.** Fail-closed чтение реализовано: `head` при отсутствии
`scan-status` возвращает `pending`, `canReadManualEvidence` пускает только
`clean` (`manual-evidence.storage.ts:72-85`,
`manual-evidence.files.ts:36-49`). Но если bucket/префикс публичный,
`manual-evidence/{orderId}/{uuid}` доступен без signed URL (UUID сложно
угадать, но ключ утекает через URL/referrer/логи/скриншоты), и AV-контур
не является gate. При `MANUAL_EVIDENCE_FILES_ENABLED=false` активной
утечки нет; включать files до доказательства нельзя.

**Действие.** Отдельный private bucket (`S3_EVIDENCE_BUCKET`) или
bucket policy, запрещающая public read на `manual-evidence/*`; public
access block; проверка anonymous GET → 403; runbook/owner gate для
AV scanner (metadata `scan-status`, infected → delete/manual review);
live smoke с реальным Selectel bucket. Если owner принимает residual —
явно записать в threat model/runbook и держать flag false во всех env.

---

## P3

### P3-1 — runtime принимает `..` в storageKey в обход контракта

`resolveEvidence` проверяет только prefix + `MANUAL_EVIDENCE_STORAGE_KEY_PATTERN`
(`order-lifecycle.service.ts:214-218`). Сам regex допускает точки, включая
`..`: проба `manual-evidence/1/..` → regex `true`, а
`ManualEvidenceStorageKeySchema` → `false` (`order.ts:111-119`, refine
`!includes("..")`). Contract-тест прямо запрещает traversal
(`packages/shared/src/contracts/order.test.ts:285-315`). DB check
`position('..' in storage_key)=0` (`apps/api/drizzle/0007_dark_warpath.sql:30-32`)
спасает от записи, но при существующем объекте даст 23514 → 500/rollback
вместо 400. Иностранный orderId недостижим (в последнем сегменте нет
`/`), но валидация должна быть единой.

**Действие.** После prefix-проверки парсить `ManualEvidenceStorageKeySchema`
или добавить `!includes("..")`; маппить в `manual_evidence_invalid` 400;
тест `manual-evidence/{id}/..` → 400, state не меняется.

### P3-2 — buyer может записать seller-scope `manual_delivery`

`AcknowledgeOrderBodySchema.scope` использует полный `OrderAckScopeSchema`
включая `manual_delivery` (`packages/shared/src/contracts/order.ts:165-171,
194-203`); route `/orders/:id/acknowledge` принимает его
(`order-lifecycle.route.ts:233-249`), сервис пишет `party=buyer,
scope=input.scope` (`order-lifecycle.service.ts:559-572`). Design для
buyer перечисляет только `platform_role|seller_terms|pii_transfer|
return_policy`; seller ack — `manual_delivery` в deliver body. Сейчас
`hasBuyerAcknowledged` фильтрует required scopes, поэтому привилегии
нет, но это загрязнение данных и риск для будущих запросов
«order+scope» без party.

**Действие.** Ограничить buyer-схему четырьмя scope (или проверять в
`acknowledge`); тест: buyer `manual_delivery` → 400. В общем worktree был
незакоммиченный WIP-тест с ожиданием 400, но в HEAD PR его нет — доделать
и закоммитить.

### P3-3 — sha256/termsHash — self-declared, не проверяются

`evidenceSha256` проверяется только regex 64 hex
(`order-lifecycle.service.ts:192-194`), затем пишется в БД
(`:432-440`); S3 `HeadObject` не запрашивает `ChecksumSHA256`, presigned
PUT не подписывает checksum. `hasBuyerAcknowledged` сравнивает только
`termsVersion`, не `termsHash` (`:155-174`); seller ack пишет присланный
hash (`:442-453`). Design/spec говорят «sha256 валидируется», threat
model принимает «подделка evidence/terms» как residual. Для dispute это
не доказательство целостности.

**Действие.** Либо подписывать `ChecksumSHA256` в upload URL и сверять
`HeadObject.ChecksumSHA256`, либо явно зафиксировать в spec/threat model,
что sha/hash — заявление сторон, не fraud-контроль; buyer ack сверять
по hash с seller body. Закрыть до close 08 / D5.

### P3-4 — read-path не перепроверяет content-type/size и не пиннит ответ

`listManualEvidence` делает `head`, но проверяет только
`canReadManualEvidence` (type + flag + scanStatus)
(`order-lifecycle.service.ts:677-680`); `object.contentType`/`sizeBytes`
не сверяются повторно. `GetObjectCommand` не задаёт
`ResponseContentType`/`ResponseContentDisposition`/`ResponseCacheControl`
(`manual-evidence.storage.ts:67-70`). Если объект заменён после delivered
(или БД/бакет рассинхронизированы), clean-объект с `text/html` может
уйти в preview; PDF открывается inline; браузер может кешировать private
evidence.

**Действие.** Перед `createReadUrl` повторно проверять allowed
content-type/size; для receipt/photo — `ResponseContentType`, для PDF —
`attachment`, `ResponseCacheControl: no-store`; тест с подменой
content-type после deliver.

### P3-5 — read URL не https-only, в отличие от upload

Upload-response schema требует https в production
(`order.ts:235-243`, используется route `:265-267`). Read DTO —
`previewUrl: z.url().nullable()` (`order.ts:151-157`), `createReadUrl` не
проверяет схему; `S3_ENDPOINT` — `z.url()` без https-only (`env.ts:95`).
При http endpoint в production upload упадёт 500, а preview может уйти
по http (MITM/смешанный контент).

**Действие.** Применить `isAllowedPresignedUploadUrl`/https-only к read
URL или валидировать `S3_ENDPOINT` https на старте в production; тест
http read URL → отказ.

### P3-6 — env/config drift: TTL и bucket

`.env.example:69-74` содержит `S3_PRESIGNED_GET_TTL_SECONDS=3600`, но код
не парсит переменную и использует 300 (`manual-evidence.storage.ts:13`);
там же `S3_BUCKET=localhand-media` без пометки «evidence private».
Оператор может ожидать 1 час и общий media bucket.

**Действие.** Удалить/переименовать неиспользуемую переменную или
подключить её; задокументировать dedicated evidence bucket и TTL 5 мин
в `.env.example`/runbook; синхронизировать с P2-2.

### P3-7 — upload URL можно получить для любого своего заказа

`createManualEvidenceUpload` проверяет только seller-scope
(`order-lifecycle.service.ts:619`), не требует `shipped`/manual delivery
`seller_reported`. Продавец может наделать upload URL для delivered/
canceled заказов; объекты остаются orphan (retention A7a OPEN), 30/мин.

**Действие.** Требовать `shipped` + manual delivery (или, как минимум,
`paid`+manual), ввести per-order count/quota и cleanup; тест
delivered/canceled → 409.

### P3-8 — SDK default checksum в presigned URL; live Selectel не проверен

Presign-проба на 3.1178.0 даёт `x-amz-checksum-crc32=AAAAAA==` и
`x-amz-sdk-checksum-algorithm=CRC32` (CRC32 пустого тела), а
`X-Amz-SignedHeaders=host` — content-type не подписан. AWS S3 это
принимает (issue aws/aws-sdk-js-v3#7006), но S3-совместимый Selectel
может вести себя иначе; live smoke в PR не выполнялся (report честно
пишет об этом).

**Действие.** Live smoke с непустым файлом на реальном bucket; при 4xx
задать `requestChecksumCalculation: "WHEN_REQUIRED"` в `S3Client` и
протестировать; заодно проверить, что заявленный content-type
действительно применяется (иначе подписывать `content-type` явно).

### P3-9 — targeted DB-тест флакует; binary cookie покрыт не буквально

На чистом `88d7209` `pnpm --filter @localhand/api exec vitest run
src/orders/order-lifecycle.route.db.test.ts` дважды дал **exit 1**
(1–2 failed) с FK `sellers_user_id_users_id_fk`/`orders_shop_id...` —
похоже на гонку `TRUNCATE` в `beforeEach` при конкурентном запуске
тестов; с `--no-file-parallelism --sequence.concurrent=false` — **16/16
exit 0**, полный `pnpm verify` — **438/438 exit 0**. Evidence
`green.txt` 16/16 не воспроизводится дефолтной командой в моём окружении.

Deferred «binary cookie 401» покрыт только ASCII `broken`
(`order-lifecycle.route.db.test.ts:808-813`); моя проба с `\xff\xfe`,
`%FF%FE` и `broken` дала 401 (не 500/429), поведение верное, но
binary-кейс в PR-тесте отсутствует.

**Действие.** Сделать DB-тесты детерминированными (`describe.sequential`
/ `sequence.concurrent: false` или отдельная БД на файл); добавить
реальный binary-cookie кейс. Не блокирует merge, но evidence должен
быть воспроизводим.

### P3-10 — AV TOCTOU: reusable PUT и signed GET не пиннят объект

Presigned PUT многоразовый до 10 мин (`manual-evidence.storage.ts:12,
57-61`). После clean-scan продавец может перезаписать объект; новый PUT
без metadata сбрасывает `scan-status` в pending, и следующий `head`
заблокирует чтение. Но уже выданный signed GET не проверяет metadata:
если `head` прошёл до перезаписи, а браузер скачал после, он получит
новый объект. Окно узкое, но AV-контур не атомарен с выдачей URL.

**Действие.** Пиннить версию/ETag в signed GET (`VersionId`/`IfMatch`),
после scan копировать clean-объект в отдельный immutable read-key,
или делать upload URL одноразовым (delete/deny overwrite после scan);
live smoke/тест на overwrite после clean.

---

## Проверено и в порядке

- **Authz/IDOR.** Все новые ручки — `sessionGuard`; buyer-scope
  `orders.buyer_user_id`, seller-scope `shops.seller_id → sellers.user_id`
  (`findScopedOrder`, `order-lifecycle.service.ts:105-125`); foreign/
  nonexistent → 404 до lock, 403 нет; роль — от endpoint, не из body.
  Тесты `route.db.test.ts:288-321` (401/404, 404-before-lock) зелёные.
- **Replay/status confusion.** Advisory `order:{id}` + `FOR UPDATE`;
  conditional update `WHERE status=...`; unique `(order_id,to_status)`;
  event insert без `ON CONFLICT DO NOTHING`; replay 200 без события;
  `paid` deliver → 409 `order_not_shipped`; manual deliver без
  evidence/ack → 409; buyer manual → 409 `buyer_confirm_unavailable`.
  Проверено тестами и кодом (`order-lifecycle.service.ts:342-465`).
- **Manual deliver tx.** Evidence lookup, `shipped→delivered`,
  delivery `seller_reported→delivered`, `delivery_events`, order event и
  seller ack — в одной транзакции; CDEK не вызывается
  (`order-lifecycle.service.ts:427-463`, `shipment.service.ts:656-695`).
- **Evidence upload/read.** Key `manual-evidence/{orderId}/{uuid}`
  (`manual-evidence.storage.ts:29-31`); PUT TTL 600, GET TTL 300; prefix
  `manual-evidence/{orderId}/`; `head` fail-closed pending/absent/infected;
  read DTO только `type/createdAt/previewUrl`, deleted → `[]`, foreign →
  404 (`service.ts:645-693`; tests `route.db.test.ts:582-738`).
- **Rate/DoS/no-store/logs.** 401 в `onRequest` до 429; keyGenerator
  `sessionUser.id`, без IP fallback; 30/10/60 buckets; bodyLimit 16 KiB →
  413; `no-store` на всех ответах; `reject`-лог ровно
  `order_id/from_status/to_status/actor_role/code`, без track/body/PII
  (`route.ts:102-153`, tests `:807-885`). 429 state не меняет.
- **B6 payments.** `payments-b6.txt` 2 passed; код платежей не менялся;
  поздний/replay webhook и новый ключ на shipped/delivered — 409/без
  lifecycle.
- **Зависимости/supply chain.** `@aws-sdk/client-s3` и
  `@aws-sdk/s3-request-presigner` ровно 3.1178.0, ADR 0001/versions;
  lockfile integrity есть; `pnpm install --frozen-lockfile --offline` 0;
  `pnpm audit --prod` 0 (no known vulnerabilities). Секретов/PII в diff
  нет, `check:public` 0.
- **Границы.** Diff не трогает `apps/web`, `openspec/specs/`,
  `openspec/changes/11*`, UI; только 08 tasks + API/shared/tests/evidence.
  Size 1062 additions (≤1200). `pnpm verify` на чистом head 0.
- **a11y.** UI-diff в PR нет; клавиатура/фокус/labels/контраст/семантика —
  N/A для B2, C2–C4 обязаны сделать `<ol>/<time>`, `aria-disabled`+
  `aria-describedby`, axe. Регрессии нет.
- **Prompt injection.** LLM-функций в PR нет (AI — #110), surface N/A.
- **Cancel/refund.** Вне change; cancel endpoint нет; delivery
  canceled/failed → 409, не изменение order. 11 не тронут.

## Команды и exit

Worktree `<worktree>` (detached `88d7209`, clean);
Node 26.13.1, pnpm 12.23.0; PG18 `localhand-db:5433`, тестовая БД
`localhand_test` (не прод; TRUNCATE только тестовой БД).

| Команда / проверка | Exit | Результат |
|---|---:|---|
| `git diff --name-status main...HEAD` | 0 | только API/shared/tests/08 tasks/evidence; нет UI/specs/11 |
| `pnpm install --frozen-lockfile --offline` | 0 | 400 packages; lockfile policy pass |
| `pnpm audit --prod` | 0 | no known vulnerabilities |
| `DATABASE_URL_TEST=…/localhand_test pnpm verify` | 0 | api 438, shared 171, web 287, i18n 4; openspec 11/11; check:public 1182; diff-check clean |
| targeted lifecycle default | **1** | 1–2/16 failed (FK race) — P3-9 |
| targeted lifecycle `--no-file-parallelism --sequence.concurrent=false` | 0 | 16/16 |
| `pnpm --filter @localhand/api test` | 0 | 49 files / 438 tests |
| `pnpm --filter @localhand/shared test -- --run` | 0 | 12 files / 171 tests |
| `pnpm typecheck` / `lint` / `format:check` | 0 / 0 / 0 | clean |
| `pnpm check:public` | 0 | 1182 tracked files, no secrets/PII |
| `node scripts/check-i18n.mjs` | 0 | baseline 0 |
| `pnpm openspec:validate` | 0 | 11 passed, 0 failed |
| `git diff --check main...HEAD` | 0 | clean |
| binary-cookie probe (`\xff\xfe`, `%FF%FE`, `broken`) | 0 | 401 each, no 500/429 |
| presign probe (SDK 3.1178.0) | 0 | `X-Amz-Expires=600`, `SignedHeaders=host`, empty-payload crc32; no network |
| regex probe `manual-evidence/1/..` | 0 | regex true, schema false (P3-1) |
| `gh pr view 122` | 0 | head `88d7209`, base `0da8b62`, MERGEABLE |
| `gh pr checks 122` | 1 | `verify` pass; `review-gate` fail (ожидаемо до review) |

> Примечание: общий worker-worktree `<worktree>` содержал
> незакоммиченный тестовый WIP (`buildWithEvidence`, type error), из-за
> него первый `pnpm verify` падал на build. Все финальные прогоны — на
> чистом detached worktree `88d7209`; к PR dirty-файл не относится.

## Остаточный риск / owner

- **S3 live smoke, private bucket, AV scanner, delete/manual review** —
  owner/DevOps/QA gate; P2-2; до доказательства `MANUAL_EVIDENCE_FILES_ENABLED=false`.
- **Legal source/review terms/ack, A7a retention/erasure** — owner/legal
  OPEN; report/handoff это честно фиксируют.
- **Rate limit in-memory, 401 без лимита, metrics, self-purchase** —
  threat model 08 L10/D1; P3 accepted; metrics owner D5 до close 08.
- **D5** — обновить ссылки API/UI-тестов и threat model после B2/C.
- **Cancel/refund/dispute** — отдельный change 11; 08 не обещает возврат.

## Эскалация

Активной P0/P1-уязвимости нет; в дефолтной конфигурации files выключены,
track/handover fail-closed. Немедленная эскалация как P0/P1 не требуется.
**REQUEST_CHANGES** по P2-1 (code fix) и P2-2 (доказательство private
bucket/AV или owner-residual с flag=false). После P2-1 + evidence/owner
фиксации — планирую APPROVE; P3 можно закрывать до close 08/D5.
