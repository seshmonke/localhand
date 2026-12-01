# Report: S5-1a C2b — receipt/photo evidence UI (files flag)

> **Context:** `status: done (local branch, no PR)` · `updated: 2026-12-01` ·
> `owner: scrum-worker` · `sprint: 5` · `task: S5-1a-c2b` ·
> `change: 08-order-lifecycle` · `tier: T2-путь, UI only` ·
> `branch: task/S5-1a-c2b-files` · `base: feb8a93` · `head: 98a7c83` ·
> links: [brief](brief.md) · [handoff](handoff.md) · [evidence](evidence/) ·
> [spec](../../../../../openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md)

## Итог для координатора (≤ 10 строк)

- Статус: **done локально** — RED → GREEN → copy, без push/PR/merge.
- Сделано: UI receipt/photo evidence за `VITE_MANUAL_EVIDENCE_FILES_ENABLED`
  (`false` по умолчанию): тип, JPEG/PNG/PDF + 10 МБ, sha256 байтов,
  upload-url → PUT signed URL (mock) → deliver `evidenceRef=storageKey`;
  files off сохраняет track C2a; C2a P3 copy + `ackTitle` test.
- Коммиты: `fac843b` RED → `f4570d4` GREEN → `6cf1f1c` copy →
  `3f80158`/`98a7c83` test guards.
- Evidence: [evidence/](evidence/) — targeted 18→0, web 381/381,
  axe 16 scans/0 violations, verify exit 0, size 686/36 code+tests.
- Copy: draft, slop/motif clean; Copywriter review — оркестратор.
- Блокеры: legal OPEN; permanent D4 e2e/axe — debt; флаги off.

## AC и evidence

| AC | Проверка | Результат | Ссылка |
|---|---|---|---|
| Флаг `VITE_MANUAL_EVIDENCE_FILES_ENABLED` default `false`; files off — receipt/photo UI и upload-запросов нет, track C2a не меняется; оба off — секции нет | features unit; `it.each(false,true)` track flow без upload; C2a flag-off tests | pass | `evidence/green-targeted.txt` |
| Files on: выбор receipt/photo, file input JPEG/PNG/PDF, client MIME/size; sha256 **байтов** Web Crypto; upload-url → PUT → deliver с key/hash; pending, submit disabled без файла/ack | receipt happy path: upload body, PUT headers/credentials, deliver body sha `9e85…`; progress + double-submit guard; disabled states | pass | `evidence/green-targeted.txt` |
| Ошибки upload-url/PUT/deliver 400/409/429 — сообщение по коду, форма/файл сохраняются для retry; смена типа очищает File, старый не отправляется | `it.each` upload-url 400/409/429, PUT 400/409/429, deliver 400/409/429 + retry; radio switch clears input и шлёт только новый файл | pass | `evidence/green-targeted.txt` |
| Успех → refetch order/events/delivery, read-only, focus; actions исчезают; storageKey/hash не в DOM | delivery+events reads >1, notice focus, section absent, body text без key/hash | pass | `evidence/green-targeted.txt` |
| C2a P3: `ackHint`/`ready` по Copywriter; `ackTitle` jsdom test; split `acknowledgment_required` — остаток | новые значения + group assertion; split записан в Handoff | pass | `evidence/green-targeted.txt`, `ru.ts` |
| a11y: labels/hint/error association, keyboard, aria-live, focus; axe 320/1440 files off/on | jsdom: radio Space, file hint/error describedby, ack aria-live, notice focus; axe 16 scans 0 violations | pass | `evidence/axe-run.txt`, `evidence/axe-summary.txt` |
| Copy: новые строки draft; slop/motif pre-check; review не-автора — оркестратор | 15 values draft; `slop-check`/`motif-check` exit 0; request в evidence | pass | `evidence/slop.txt`, `evidence/motif.txt`, `evidence/copy-review-request.md` |
| Existing C1/C2a/ship tests не ослаблены; size ≤700 | web 381/381 (было 363); C2a assertions усилены; code+tests 686/36 | pass | `evidence/green-web.txt`, `evidence/size.txt` |

## TDD / ATDD

- RED (`fac843b`, test-only): `pnpm --filter @localhand/web exec vitest run
  src/lib/features.test.ts src/components/admin/AdminDeliveryCard.test.tsx` →
  **18 failed / 89 passed (107)**; причины ожидаемые: нет
  `isManualEvidenceFilesEnabled`, нет radiogroup/file input/PUT-цепочки,
  старые ack-строки.
- GREEN: та же команда → **108/108** (+1 case после RED; см.
  `green-targeted.txt`); full web → **381/381**.
- REFACTOR: sha256 вынесен в `toHex`; поведение не менялось.
- ATDD happy: files on + receipt → upload-url `{type,contentType,sizeBytes}`
  → PUT с `Content-Type`/`credentials: omit` → deliver с `evidenceRef`,
  `evidenceSha256`, terms; refetch/read-only/focus.
- ATDD error: upload-url/PUT/deliver 400/409/429 → сообщение, файл и ack
  сохранены, retry успешен; смена `Чек`→`Фото` очищает File.
- ATDD gate: files off → только track, без upload; files on + deliver off →
  секции нет.

## Изменения

- `apps/web/src/components/admin/AdminDeliveryCard.tsx` — выбор типа,
  file input, client validation, sha256 байтов, upload-url/PUT, deliver,
  error mapping, progress.
- `apps/web/src/lib/api.ts` — `requestManualEvidenceUpload` (dev-aware
  presigned URL schema) и `putManualEvidenceFile` (`credentials: omit`).
- `apps/web/src/lib/features.ts`, `apps/web/.env.example` — флаг default
  `false`.
- `packages/i18n/src/resources/ru.ts` — 13 draft-ключей files + 2 P3-значения.
- Тесты: `AdminDeliveryCard.test.tsx`, `features.test.ts`.
- Контракты/схема/миграции/зависимости: **нет**; server/shared/OpenSpec
  behavior не менялись.

## Проверки

| Команда | Exit | Вывод (хвост) |
|---|---:|---|
| targeted vitest | 0 | 108/108 (green-targeted) |
| `pnpm --filter @localhand/web test` | 0 | 381/381 |
| `pnpm --filter @localhand/web typecheck` | 0 | tsc web + e2e |
| `pnpm check:i18n` | 0 | 748 keys, 0 findings |
| `pnpm lint` | 0 | oxlint clean |
| ad-hoc axe on/off | 0 | 8 tests, 16 scans, 0 violations |
| `pnpm verify` | 0 | см. `evidence/verify.txt` |
| verified SHA | — | `9431bbe` (docs HEAD; code `98a7c83`) |
| `git diff --check feb8a93..HEAD` | 0 | clean |
| size code+tests | — | 686 additions / 36 deletions |

## Doc change и drift

- Host-файл: `No doc change: host docs unchanged; task artifacts in .scrum.`
- Stale claims: none; строки помечены draft, legal/AV OPEN не выданы за финал.
- Обещание теста: RED/GREEN, axe и verify — ссылки выше.
- Старые имена/будущее как текущее: none; buyer UI/AV/S3 live не обещаются.

## Handoff

- Что осталось: Copywriter review новых строк (оркестратор); permanent D4
  browser e2e/axe; split `acknowledgment_required` — только server PBI.
- Грабли: deliver для файла передаёт `storageKey` в `evidenceRef` (контракт
  strict DTO не имеет отдельного `storageKey`); sha256 — байтов файла;
  PUT идёт без cookie; files on/manual server gate — независимые.
- Открытые треды: `#task-S5-1a-c2b` (copy review, PR), `#spec` не требуется.
- Следующий шаг: review/PR оркестратором; флаг off до legal + D4.

## Блокеры

- Legal OPEN: seller terms/ack + receipt/photo retention/AV.
- Включение флагов — только после legal + D4; UI-флаг не заменяет
  `MANUAL_EVIDENCE_FILES_ENABLED` и `MANUAL_DELIVERY_API_ENABLED` на сервере.

## Read-back получателя (если передаётся)

«Понял: … Делаю: … Не трогаю: …»
