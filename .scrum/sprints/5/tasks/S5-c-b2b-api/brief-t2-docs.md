# S5-c-b2b-api · T2-артефакты среза

После wiring GREEN `983b408` и независимого ревью. Документы — не
новый PBI: обновляют уже принятые L4/L4c/L8, runbook и SLO-след
для default-deny среза.

**Цель:** threat model и runbook описывают серверную блокировку как
факт кода и проверяемый гейт: off по умолчанию, deny до evidence/ack/
storage, СДЭК/ship/read/replay не затронуты, сборка без gate не
допустимый fallback. SLO-сигнал: структурный отказ `manual_delivery_disabled`
с ролью/кодом без PII; существующие p95/error/availability остаются
в силе, runtime не измеряется.

**Owns:**
- `docs/quality/threat-model.md`: L4/L4c/L8 — ссылки на
  `order-lifecycle.manual-gate.test.ts` (MG-*), маршрутные
  `MG-BUYER-409`, `MG-SELLER-409`, `MG-REPLAY-*` в
  `order-lifecycle.route.db.test.ts`; default-deny и откат.
- `docs/stack/runbooks/manual-evidence-storage.md` или отдельный
  `delivery-manual-confirm.md`: включение/выключение
  `MANUAL_DELIVERY_API_ENABLED`, что off не откатывает записанные
  факты, что API без gate не fallback, files gate отдельно.
- `openspec/changes/08-order-lifecycle/tasks.md`: B5a–c чекбоксы
  только по фактам (config/policy/wire/verify), без закрытия
  B4a/D1–D7/A7a.
- `docs/tasks/05-mvp-foundation.md` и trace — только если SM
  попросит; иначе не трогать.

**Не делать:** не менять код, Web, флаги, env, версии документов,
legal/retention, track-only, Task 2 (re-ack/ротация), не выдавать
runtime SLO. Не менять `openspec/specs/`.

**Выход:** read-back, diff docs-only, `git diff --check`,
`openspec validate ... --strict` без изменений; evidence
`evidence/04-t2-docs.txt`; commit отдельно; без push/merge.
