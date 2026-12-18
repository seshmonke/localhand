# Handoff: S5-1a-a2b

## Read-back (до первой правки)

Понял: A2b change `08-order-lifecycle` — `MANUAL_EVIDENCE_FILES_ENABLED`
default `false`; track/handover не зависят от files gate и не обходят
manual gate; receipt/photo upload-url при off → 409
`manual_evidence_files_disabled` без PUT URL; scoped GET/read без
побочных эффектов и clean-only preview; при files on manual deliver
clean принимается, pending → 409 без удаления/мутаций, infected →
best-effort `storage.delete` + 409 без мутаций lifecycle (ошибка
удаления → `deleteFailed: true` + структурный лог
`evidence_delete_failed`). Использовать `nextManualEvidenceScanAction`
как единый контур quarantine/delete. Внешний AV scanner и live S3 smoke —
owner/DevSecOps debt до включения флага; фиксируется в
runbook/threat model/ADR, не выдаётся за выполненное.

Делаю: RED-тесты в `order-lifecycle.route.db.test.ts` (infected delete,
отсутствие мутаций, pending без delete, deleteFailed-лог, handover при
files off/manual gate), усиление существующих preview/env тестов без
дублей; минимальный код в `order-lifecycle.service.ts`; negative
control мутацией с откатом; обновление runbook/threat model/ADR;
targeted tests, `pnpm verify`, prettier/diff-check/size; report/evidence.

Не трогаю: UI/web, payments, shared-контракты, миграции,
`openspec/specs/`, `tasks.md`, state/board/README/sprint/events, чужие
task-папки, зависимости. Не коммичу/пушу/PR/merge.

Стоп-условие: нужно менять контракты/схему/спеку за пределами owns;
тест падает не по ожидаемой причине или нужно ослабить существующий;
3 неудачи подряд; нужно решение владельца/Architect; diff > 1200.

## Итог

- Статус: выполнено; код/тесты/docs в owns, без commit/PR/merge.
- Реализация: `resolveEvidence` использует `nextManualEvidenceScanAction`
  (clean — приём; pending — 409 без delete/мутаций; infected —
  best-effort delete + 409 без мутаций; ошибка delete →
  `deleteFailed`/`evidence_delete_failed`). Флаги default off.
- Тесты: RED `evidence/01-red-targeted.txt` (2 A2B падения), GREEN
  `evidence/02-green-targeted.txt`, negative control
  `evidence/03-negative-control.txt` (мутация откачена), targeted final
  `evidence/04-targeted-final.txt` (127 passed), verify
  `evidence/05-verify.txt` (exit 0), prettier/diff-check/size
  `evidence/06-prettier-diff-size.txt` (249 additions code+tests).
- Docs: `docs/stack/runbooks/manual-evidence-storage.md`,
  `docs/quality/threat-model.md` (08/A2b), ADR 0008 (A2b/AV debt).
- Осталось/блокеры: внешний AV-сканер и live S3 smoke — owner/DevSecOps
  debt до включения `MANUAL_EVIDENCE_FILES_ENABLED`; flags не включать.
- OpenSpec: `No spec change: поведение gate уже описано; добавляются
  infected-delete и фиксация внешнего AV/live debt`.
- Отчёт: `.scrum/sprints/5/tasks/S5-1a-a2b/report.md`.
