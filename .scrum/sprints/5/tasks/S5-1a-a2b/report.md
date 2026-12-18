# Report: S5-1a-a2b — A2b files gate, infected delete, AV contour

Статус: выполнено (код + тесты + docs), ветка `task/S5-1a-a2b-av`,
commit/PR не создавались по инструкции. Флаги
`MANUAL_DELIVERY_API_ENABLED` и `MANUAL_EVIDENCE_FILES_ENABLED` остаются
`false` по умолчанию.

## Что сделано

- `apps/api/src/orders/order-lifecycle.service.ts`: `resolveEvidence`
  переведён на единый контур `nextManualEvidenceScanAction`:
  - `clean` (`keep`) — принимается как раньше;
  - `pending` (`quarantine`) — `409 manual_evidence_files_disabled`,
    объект не удаляется, мутаций lifecycle нет;
  - `infected` (`delete_and_manual_review`) — best-effort
    `storage.delete(key)`, затем `409 manual_evidence_files_disabled`
    без мутаций order/delivery/evidence/ack/events; ошибка удаления →
    `deleteFailed: true` и структурный лог `evidence_delete_failed`
    (`code`, `order_id`) через существующий `reject`.
- `apps/api/src/orders/order-lifecycle.route.db.test.ts`:
  - `A2B-FILES-PENDING-AND-INFECTED` — pending без delete/мутаций;
    infected удаляется и даёт 409 без мутаций lifecycle;
  - `A2B-FILES-DELETE-FAIL` — ошибка delete → лог
    `evidence_delete_failed` без PII/ключа/hash, снимок без мутаций;
  - `A2B-HANDOVER-FILES-OFF` — `handover_code` при files off
    принимается и не обходит manual gate;
  - `MG-PREVIEW-OFF`/`MG-PREVIEW-ON` усилены: добавлен `pending` в
    матрицу scan-состояний и проверка, что scoped read не вызывает
    `storage.delete` (без побочных эффектов);
  - `fails closed when S3 storage is not configured` расширен на
    manual deliver receipt при files on и `storage=null`.
- `apps/api/src/env.test.ts`: files gate default `false` (включая `""`,
  `"false"`), полный минимальный private S3 даёт валидные настройки,
  отсутствие любого из обязательных S3-полей при files on отклоняет
  старт, `resolveEvidenceStorageSettings` fail-closed при неполном
  наборе, dedicated bucket отдельно от `S3_BUCKET`.
- Docs:
  - `docs/stack/runbooks/manual-evidence-storage.md` — A2b: сканер
    пишет `scan-status`; clean/pending/infected в manual deliver; API
    best-effort удаляет infected и пишет `evidence_delete_failed`;
    `manual_review` — ручной разбор ops по логу/тикету; live S3 smoke —
    owner/DevSecOps debt до включения флага; флаги default off.
  - `docs/quality/threat-model.md` (08) — A2b-ссылки на тесты и
    остаточный риск: внешний AV-сканер и live S3 smoke не выполнены,
    owner/DevSecOps debt, flags off.
  - `docs/stack/adr/0008-order-lifecycle.md` — строка про A2b
    files gate/AV и owner/DevSecOps debt без выдачи за выполненное.

## TDD evidence

- RED (до кода): `evidence/01-red-targeted.txt` — 2 новых теста упали
  по ожидаемой причине (`delete` не вызывался сервисом), 125 passed.
- GREEN (после минимального кода): `evidence/02-green-targeted.txt` —
  127 passed.
- Negative control: `evidence/03-negative-control.txt` — мутация
  «infected-ветка пропускает `storage.delete`» уронила 2 A2B-теста;
  мутация откачена (код восстановлен, повторный GREEN — в
  `04-targeted-final.txt`).
- Targeted final: `evidence/04-targeted-final.txt` — 3 files, 127 tests
  passed, exit 0 (`order-lifecycle.route.db.test.ts`,
  `manual-evidence.files.test.ts`, `env.test.ts`).
- REFACTOR: не требовался; production diff минимальный (только ветка
  scan action в `resolveEvidence`).

## Проверки и размер

- `DATABASE_URL_TEST=postgres://localhand@127.0.0.1:55482/localhand_test pnpm verify`
  — exit 0 (`evidence/05-verify.txt`), openspec validate --all --strict
  12/12, api 549 passed, web 433 passed, shared 219 passed.
- Prettier/diff-check/size — `evidence/06-prettier-diff-size.txt`:
  prettier exit 0, `git diff --check` exit 0, code+tests additions 249,
  deletions 9 (≤ 1200), docs отдельно.
- Абсолютные пути в evidence заменены на `<worktree>`.

## AC ↔ доказательства

- AC-1: `order-lifecycle.service.ts` + `A2B-FILES-PENDING-AND-INFECTED`,
  `A2B-FILES-DELETE-FAIL`; clean acceptance — существующий
  `RB-ORPHAN-S3` и `requires evidence and ack...`.
- AC-2: существующие `reads evidence with a clean-only preview...`,
  `MG-PREVIEW-OFF/ON` + усиление (pending, delete spy, metadata row).
- AC-3: `env.test.ts`, `manual-evidence.files.test.ts`,
  `MG-UPLOAD-OFF/ON`, `MG-SELLER-409`, `A2B-HANDOVER-FILES-OFF`,
  `fails closed when S3 storage is not configured`.
- AC-4: RED/GREEN/negative control выше; существующие тесты не
  ослаблялись.
- AC-5: runbook, threat model 08, ADR 0008 обновлены; внешний AV и
  live smoke честно зафиксированы как невыполненный debt.
- AC-6: verify/targeted/prettier/diff-check/size — exit 0.
- AC-7: docs-only в пределах owns.
  `No spec change: поведение gate уже описано; добавляются
  infected-delete и фиксация внешнего AV/live debt`.

## Что осталось / вне скоупа

- Внешний AV-сканер, который пишет `scan-status` (`pending|clean|
  infected`), и live S3 smoke на реальном Selectel bucket — не
  реализовывались и не выполнялись: owner/DevSecOps debt до включения
  `MANUAL_EVIDENCE_FILES_ENABLED` (флаги не включаются).
- `manual_review` infected-объекта при сбое удаления — ручная
  ops-процедура по логу `evidence_delete_failed`/тикету (без нового API).
- Коммит/PR/merge не делались по инструкции.

## Блокеры

- Нет. Для включения files flag в будущем нужен owner/DevSecOps-гейт:
  внешний сканер + live S3 smoke.
