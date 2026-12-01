# S5-1a C2b — receipt/photo evidence UI (files flag)

Sprint 5 · cycle 3 · срез S5-1a, change 08 · T2-путь, UI only ·
base main `feb8a93`. Флаги off; server/shared/OpenSpec behavior не менять
(сервер upload-url/files gate уже есть).

## Цель

При `VITE_MANUAL_EVIDENCE_FILES_ENABLED=true` продавец может приложить
receipt/photo к manual deliver: upload-url → PUT в private storage →
deliver с `storageKey` + sha256 байтов. Files off — только track, без
upload. Реальный S3/AV — live gate, не здесь.

## AC

- [ ] Флаг `VITE_MANUAL_EVIDENCE_FILES_ENABLED` default `false`;
      files off: receipt/photo UI и upload-запросов нет, track-флоу C2a
      не меняется. Оба флага off — секции нет.
- [ ] Files on: выбор receipt/photo, file input JPEG/PNG/PDF,
      client MIME/size по контракту, sha256 **байтов** через Web Crypto;
      upload-url → PUT (signed URL) → deliver с `storageKey`/sha256;
      прогресс/pending, submit disabled без выбора/ack.
- [ ] Ошибки upload-url/PUT/deliver (400/409/429) — сообщение по коду,
      форма и выбранный файл не теряются для retry; смена типа evidence
      очищает прежний File (C1 SEC-03), не отправляет старый файл.
- [ ] Успех → refetch order/events/delivery, read-only, focus; после
      delivered actions исчезают; storageKey/hash не выводятся в DOM.
- [ ] C2a P3: copy `ackHint`/`ready` по Copywriter; `ackTitle` jsdom
      test; split `acknowledgment_required` не менять без server PBI —
      зафиксировать остаток.
- [ ] a11y: labels/hint/error association, keyboard, aria-live, focus;
      ad-hoc axe 320/1440 light/dark files off/on. Permanent D4 — debt.
- [ ] Copy: новые строки draft; Copywriter review не-автора; legal OPEN.
- [ ] Existing C1/C2a/ship tests не ослаблять; size ≤700.

## Границы

`apps/web`, `packages/i18n/src/resources/ru.ts`, тесты; без server/
shared/OpenSpec behavior, без реального S3/AV/PUT в сеть (mock fetch),
без buyer UI, миграций, #128 кода. Files flag default false.

## Evidence

RED/GREEN targeted/web, upload-url/PUT/deliver errors, file switch,
sha256 bytes, axe, verify, size. Report/handoff.
