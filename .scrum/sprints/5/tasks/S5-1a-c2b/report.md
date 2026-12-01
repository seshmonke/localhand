# Report: S5-1a C2b — receipt/photo evidence UI (files flag)

> **Context:** `status: done (local branch, no PR)` · `updated: 2026-12-02` ·
> `owner: scrum-worker` · `sprint: 5` · `task: S5-1a-c2b` ·
> `change: 08-order-lifecycle` · `tier: T2-путь, UI only` ·
> `branch: task/S5-1a-c2b-files` · `base: feb8a93` · `head: 104d56e` ·
> links: [brief](brief.md) · [handoff](handoff.md) · [evidence](evidence/) ·
> [spec](../../../../../openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md)

## Итог для координатора (≤ 10 строк)

- Статус: **done локально после review 137 (copy P2 + security P3)** — без
  push/PR/merge; флаги off.
- Сделано: UI receipt/photo evidence за `VITE_MANUAL_EVIDENCE_FILES_ENABLED`
  (`false`): тип, JPEG/PNG/PDF + 10 МБ, sha256 байтов, upload-url → PUT
  signed URL (mock) → deliver `evidenceRef=storageKey`; files off — track C2a.
- Review 137 copy: `ready` только при готовности, `file.required` при ack без
  файла; «Квитанция»; уточнены hint/type/filesDisabled; tests 1:1.
- Review 137 security: на pending заморожены type/file/ack, ack читается из
  checkbox-ref, добавлены `aria-busy` + live-status; mid-flight test.
- Коммиты: `fac843b` RED → `f4570d4` GREEN → `6cf1f1c` copy →
  `3f80158`/`98a7c83` guards → `29cec30`/`ca8e0a9` copy P2 →
  `a1610d5`/`104d56e` security P3.
- Evidence: targeted 109/109, web 382/382, verify exit 0; size 776/40
  code+tests (см. примечание); axe 16 scans/0 на `7f2b670`.
- Осталось: P3 retention/orphan-retry, copy P3 `file.size`/`error.upload`,
  permanent D4 pending/error/zoom; Copywriter re-review и legal OPEN.
- Блокеры: legal/AV/retention OPEN; включать флаги только после legal + D4;
  UI-флаг не заменяет серверные гейты.

## AC и evidence

| AC | Проверка | Результат | Ссылка |
|---|---|---|---|
| Флаг `VITE_MANUAL_EVIDENCE_FILES_ENABLED` default `false`; files off — receipt/photo UI и upload-запросов нет, track C2a не меняется; оба off — секции нет | features unit; `it.each(false,true)` track flow без upload; C2a flag-off tests | pass | `evidence/green-targeted.txt` |
| Files on: выбор receipt/photo, file input JPEG/PNG/PDF, client MIME/size; sha256 **байтов**; upload-url → PUT → deliver key/hash; pending, submit disabled без файла/ack | receipt happy path: upload body, PUT headers/credentials, deliver sha `9e85…`; progress + double-submit; disabled states | pass | `evidence/green-targeted.txt` |
| Ошибки upload-url/PUT/deliver 400/409/429 — сообщение, форма/файл для retry; смена типа очищает File | `it.each` 3 стадии + retry; radio switch clears input | pass | `evidence/green-targeted.txt` |
| Успех → refetch order/events/delivery, read-only, focus; actions исчезают; storageKey/hash не в DOM | reads >1, notice focus, section absent, body без key/hash | pass | `evidence/green-targeted.txt` |
| Review 137 copy P2: ready только при готовности; required при ack без файла; «Квитанция»; hint/type/filesDisabled | jsdom: required + aria-live, ready после файла; тексты 1:1 | pass | `evidence/green-targeted.txt`, `ru.ts` |
| Review 137 security P3: pending freeze type/file/ack; ack из input; mid-flight body не меняется; после ошибки форма согласована; `aria-busy`/live | jsdom: disabled, `aria-busy=true`, output `aria-live`; смена типа/снятие ack в полёте не меняет body; после 409 controls re-enabled, type/ack/File сохранены | pass | `evidence/green-targeted.txt`, `evidence/red-security-137.txt` |
| a11y: labels/hint/error association, keyboard, aria-live, focus; axe 320/1440 files off/on | jsdom associations/keyboard/focus; axe 16 scans 0 violations (head `7f2b670`) | pass (D4 debt) | `evidence/axe-run.txt`, `evidence/axe-summary.txt` |
| Copy: draft; changed-value slop/motif; review не-автора | `copy-changes-137.txt` exit 0; full-surface `REPEAT «файл»` exception | pass | `evidence/slop-137.txt`, `evidence/motif-137.txt`, `evidence/copy-review-request.md` |
| Existing C1/C2a/ship tests не ослаблены; size | web 382/382 (было 363); C2a assertions усилены; code+tests 776/40 | pass, size >700 | `evidence/green-web.txt`, `evidence/size.txt` |

## TDD / ATDD

- RED C2b (`fac843b`): targeted → **18 failed / 89 passed (107)**.
- RED copy review (`29cec30`): **9 failed / 96 passed (105)** — «Квитанция»,
  file hint/type, filesDisabled, ready-vs-required.
- RED security review (`a1610d5`): **1 failed / 105 passed (106)** — нет
  `aria-busy`/live и freeze контролов.
- GREEN: targeted **109/109**; full web **382/382**; `verify` exit 0.
- ATDD happy: files on + receipt → upload-url → PUT (`Content-Type`,
  `credentials: omit`) → deliver `evidenceRef`/sha; refetch/read-only/focus.
- ATDD error: upload-url/PUT/deliver 400/409/429 → сообщение, файл/ack
  сохранены, retry успешен; pending → type/file/ack disabled, body captured.
- ATDD gate: files off → только track, без upload; files on + deliver off —
  секции нет.

## Изменения

- `apps/web/src/components/admin/AdminDeliveryCard.tsx` — выбор типа,
  file input, client validation, sha256 байтов, upload-url/PUT, deliver,
  error mapping, progress, pending-freeze + `aria-busy`/live-status,
  ack-ref, review-137 copy states.
- `apps/web/src/lib/api.ts` — `requestManualEvidenceUpload` (dev-aware
  presigned schema), `putManualEvidenceFile` (`credentials: omit`).
- `apps/web/src/lib/features.ts`, `apps/web/.env.example` — флаг default
  `false`.
- `packages/i18n/src/resources/ru.ts` — 13 draft-ключей files + 2 P3-значения
  + review-137 P2 values.
- Тесты: `AdminDeliveryCard.test.tsx`, `features.test.ts`.
- Контракты/схема/миграции/зависимости: **нет**; server/shared/OpenSpec
  behavior не менялись.

## Проверки

| Команда | Exit | Вывод (хвост) |
|---|---:|---|
| targeted vitest | 0 | 109/109 (`green-targeted`) |
| `pnpm --filter @localhand/web test` | 0 | 382/382 |
| `pnpm --filter @localhand/web typecheck` | 0 | tsc web + e2e |
| `pnpm check:i18n` | 0 | 748 keys, 0 findings |
| `pnpm lint` | 0 | oxlint clean |
| ad-hoc axe on/off | 0 | 16 scans, 0 violations (head `7f2b670`) |
| `pnpm verify` | 0 | `verify_exit=0`, см. `evidence/verify.txt` |
| verified SHA | — | `104d56e` (code; docs commit after) |
| `git diff --check feb8a93..HEAD` | 0 | clean |
| size code+tests | — | **776 additions / 40 deletions** |

Примечание по size: исходный C2b был 686/36; два review-раунда (copy P2 +
security P3) добавили тесты и freeze, code+tests 776/40 — выше C2b-лимита
≤700 на 76, но в пределах PR-политики ≤1200. Срезать тесты/guard ради
цифры — ослабление.

## Doc change и drift

- Host-файл: `No doc change: host docs unchanged; task artifacts in .scrum.`
- Stale claims: none; строки draft, legal/AV/retention OPEN не выданы за финал.
- Обещание теста: RED/GREEN, axe и verify — ссылки выше.
- Старые имена/будущее как текущее: none; buyer UI/AV/S3 live не обещаются.

## Handoff

- Что осталось: Copywriter re-review P2-правок; security P3 retention/orphan
  retry (server/lifecycle PBI); copy P3 `file.size`/`error.upload`;
  permanent D4 pending/error/file-selected/200% e2e+axe.
- Грабли: deliver файла передаёт `storageKey` в `evidenceRef`;
  sha256 — байтов; PUT без cookie; files/manual gates независимы; pending
  freeze — UI-защита, server всё равно авторитетен.
- Открытые треды: `#task-S5-1a-c2b` (re-review, PR); `#spec` не требуется.
- Следующий шаг: review/PR оркестратором; флаги off до legal + D4.

## Блокеры

- Legal OPEN: seller terms/ack + receipt/photo retention/AV.
- Включение флагов — только после legal + D4; UI-флаг не заменяет
  `MANUAL_EVIDENCE_FILES_ENABLED` и `MANUAL_DELIVERY_API_ENABLED` на сервере.
