# Ревью: S5-1a-a2b — A2b files gate, infected delete, AV contour

**APPROVE** · task `S5-1a-a2b` · base `0093c438` (origin/main) →
head `0093c438` + незакоммиченный diff ветки `task/S5-1a-a2b-av` ·
PR: нет (pre-PR) · 18.12.2026.
Ревьюер не автор; код не правил, не коммитил, не мержил. `verify`/suite
не перезапускал: сверены evidence задачи и независимый
`orchestrator-verify.txt`, а также `git diff --check` и состав diff.

## Вердикт

APPROVE. Блокирующих находок нет. Достаточно для закрытия A2b в рамках
явно зафиксированного owner/DevSecOps debt (внешний AV-сканер и live S3
smoke не выполнены) при флагах `MANUAL_DELIVERY_API_ENABLED` и
`MANUAL_EVIDENCE_FILES_ENABLED` default `false`.

## AC

- AC-1 — ✅ `order-lifecycle.service.ts:254-264`: единый контур
  `nextManualEvidenceScanAction`; clean (`keep`) — прежний путь; pending
  (`quarantine`) — 409 `manual_evidence_files_disabled` без delete и без
  мутаций; infected — best-effort `storage.delete` точного ключа, затем
  409 без мутаций; ошибка delete → `deleteFailed: true` и структурный лог
  `evidence_delete_failed` (`code`, `order_id`) через существующий
  `reject` (`order-lifecycle.route.ts:108-109`). Тесты
  `A2B-FILES-PENDING-AND-INFECTED` и `A2B-FILES-DELETE-FAIL`
  (`order-lifecycle.route.db.test.ts:1681-1794`), полный снимок
  lifecycle неизменен, лог без ключа/sha/URL.
- AC-2 — ✅ scoped GET без побочных эффектов: `MG-PREVIEW-OFF/ON`
  (`:2820-2901`) усилен `pending`, проверкой metadata row, отсутствия
  `delete`/`readUrl` при off, `head` не вызывается при off; без scope
  404; `deleted_at` исключён — существующий `reads evidence with a
  clean-only preview...` (`:1634-1680`); clean-only preview сохранён.
- AC-3 — ✅ `env.test.ts`: default `false` (unset/`""`/`"false"`),
  минимальный private S3 даёт валидные настройки, отсутствие любого из
  пяти обязательных полей при files on отклоняет старт
  (`/private/`), при off `resolveEvidenceStorageSettings` → `null`,
  dedicated bucket отдельно от `S3_BUCKET`; `MG-UPLOAD-OFF/ON`,
  `MG-SELLER-409`, `A2B-HANDOVER-FILES-OFF`
  (`:1795-1855`), `fails closed when S3 storage is not configured`
  (`:1598-1631`, расширен на manual deliver receipt при `storage=null`).
  `track`/`handover_code` по-прежнему не зависят от files gate и не
  обходят manual gate.
- AC-4 — ✅ RED `evidence/01-red-targeted.txt` (2 новых A2B-теста
  падают по ожидаемой причине: `delete` вызван 0 раз; 125 passed),
  GREEN `02-green-targeted.txt`/`04-targeted-final.txt` (127 passed),
  negative control `03-negative-control.txt` (мутация «infected пропускает
  delete» валит те же 2 теста, откат подтверждён повторным GREEN).
  Существующие тесты не ослаблены: только усиление/сохранение проверок.
- AC-5 — ✅ runbook (`manual-evidence-storage.md:54-85`), threat model 08
  (`:319-334`, `:563-570`), ADR 0008 (`:127-132`, `:181-186`) честно
  фиксируют: внешний AV-сканер и live S3 smoke не реализованы/не
  выполнялись — owner/DevSecOps debt до включения флага; флаги off; за
  выполненное не выдаются; ссылки на тесты корректны.
- AC-6 — ✅ `05-verify.txt` и `orchestrator-verify.txt`: exit 0, API 549,
  web 433, shared 219, i18n 4, `openspec validate --all --strict` 12/12;
  prettier и `git diff --check` exit 0; size code+tests 249 additions /
  9 deletions (≤1200); абсолютных путей/PII/секретов в task-папке нет.
- AC-7 — ✅ `No spec change` обоснован брифом: behavior gate (409 без PUT
  URL, clean-only preview, scoped metadata/404) уже в spec/design;
  infected delete — внутренний side-effect открытого A2b-контура
  (`design.md:154`); `openspec/specs`, `tasks.md` не тронуты.

## Findings

P0/P1/P2: нет.

- **P3** `docs/quality/threat-model.md:327-330` — формулировка «storage
  delete/head/readUrl не вызываются при off/не-clean» неточна: при files
  on для не-clean `head` вызывается дважды (`order-lifecycle.route.db.test.ts:2892`),
  не вызываются `delete` и `readUrl`; `head` не вызывается только при
  files off. Действие: уточнить формулировку при следующей правке docs.
- **P3** `docs/stack/runbooks/manual-evidence-storage.md:55-59` vs `:65-69` —
  сканер описан как обрабатывающий infected удалением, хотя удаление
  infected по API делает `resolveEvidence`, а сам сканер не реализован.
  Действие: явно разделить ответственность (сканер пишет `scan-status`/
  эскалирует `manual_review`, API удаляет при deliver). На честность
  фиксации debt не влияет.
- **P3** `.scrum/sprints/5/tasks/S5-1a-a2b/report.md:75-92` — в AC↔evidence
  не указано действующее T2-исключение по mutation/SAST/alert/RUM (оно
  есть в `docs/quality/threat-model.md:489-494` и
  `.scrum/sprints/5/sprint.md:70`). Действие: добавить ссылку в PR-описание.

## Drift

- Старые имена не остались; коды/поля совпадают в коде, тестах и docs
  (`nextManualEvidenceScanAction`, `evidence_delete_failed`,
  `manual_evidence_files_disabled`).
- Будущее не выдано за текущее: AV-сканер и live S3 smoke везде помечены
  как невыполненный owner/DevSecOps debt; флаги default `false`.
- Обещания тестов имеют ссылки на реальные тесты; единственная неточность
  про `head` — P3 выше.
- Trace: brief → change 08 (A2b) → code/tests → report/handoff → evidence;
  PR отсутствует (pre-PR по инструкции); board/state/sprint/README не
  менялись — соответствует брифу.

## Scope и T2-гейты

- Diff только owns: 6 файлов (`order-lifecycle.service.ts`,
  `order-lifecycle.route.db.test.ts`, `env.test.ts`, threat model, ADR
  0008, runbook) + task-папка. UI/web, payments, shared/контракты,
  миграции, `openspec/specs`, `tasks.md`, state/board/README/sprint/
  events, чужие task-папки и зависимости не тронуты.
- T2: threat model обновлён; contract/property не менялись; логи
  структурные без PII/ключа/hash (проверено тестами); mutation/SAST и
  alert/RUM — действующее именованное owner-исключение до Q1.0–Q1.6;
  RED-evidence до кода есть; тесты и CI не ослаблены.
- Остаточный риск (S3 head/delete внутри DB-транзакции) уже отражён в
  threat model (`:560-562`); новый код его не расширяет сверх
  существующего delete-пути oversized.
