# Передача S5-c-b2b-api — merge candidate c92206f

## Финальный статус (2026-12-01, после re-review 129)

- Merge candidate: `c92206f33a2b0b725b2db73cab174dc3e38c8992` =
  code `9edfa1a` + docs `5500022` + tasks `c92206f`; base `5c577ee`.
- Независимые ревью: Scrum и security — **APPROVE для c92206f**
  ([Scrum](../../../reviews/129-c-b2b-api-scrum.md),
  [security](../../../reviews/129-c-b2b-api-security.md)).
- [Final verify](evidence/06-final-verify.txt): `pnpm verify` exit 0
  (api 459/459, shared 172/172, web 339/339), strict 08/all 11/11,
  `git diff --check` 0; 334 additions code+tests.
- PR #129 merged `9f8b300`; post-merge verify 0. MG-SELLER-SCOPE-LOST —
  долг P3, owner QA, срок D2/close 08; Task 2 (re-ack/ротация, полный T2)
  и остальные гейты 08 — далее по плану.

## Обновление P3 (2026-12-01, после ревью 129)

- Финальный head: `9edfa1ae335f8ec0922bc8441560b320ccdf3643` поверх docs
  `5500022c33d51797a55b8a41358a43cb4f8a1791`; коммиты `a0b3107`
  (off controls + explicit false), `82d4844` (strict RED), `9edfa1a`
  (strict GREEN). [Отчёт](report.md) · [P3 evidence](evidence/05-p3-hardening.txt) ·
  [T2 docs](evidence/04-t2-docs.txt).
- Findings: Scrum P1 `MG-SELLER-SHIPMENT` закрыт off-контролями
  (`shipment_required` + неизменный снимок); Scrum P2 `MG-PROP` —
  ретро-evidence падения на шве `bb6a8af` (4 failed | 2 passed);
  Scrum P1 `MG-SELLER-SCOPE-LOST` открывает SM в B5c со сроком D2;
  security P3 ambient env и strict guard закрыты. Runbook P3 и
  NODE_ENV-гейт override — вне брифа.
- Проверки: targeted unit + route DB 31/31 на PG18 `C.utf8`
  (и 31/31 при `MANUAL_DELIVERY_API_ENABLED=true`), focused shipment 1/1,
  API typecheck exit 0, полный `pnpm verify` exit 0 (api 459, shared 172,
  web 339), strict 11/11, `git diff --check` exit 0, 334 additions от
  `5c577ee`.
- Re-review `3c04ef4` пройден; T2-доки приняты security; merge #129
  выполнен `9f8b300`; B5c scope-lost — долг D2; далее Task 2/UI.

- Координатору (историческая запись до merge; актуальное — выше): локальная
  ветка `task/S5-c-b2b-api-floor`; head на момент P3 — `9edfa1a`;
  история wiring GREEN — `983b408fb39e399eae47ee9b09f3b6d725de4f33`
  поверх wire RED `cc565794ed2b793353452c530dfbe4188b899c4b`.
  [Отчёт](report.md) · [Wire GREEN](evidence/03-wire-green.txt) ·
  [Verify](evidence/03-wiring-verify.txt).
- `#task-S5-c-b2b-api`: флаг `MANUAL_DELIVERY_API_ENABLED` проведён через
  `buildApp`/route options; buyer ack — до транзакции, seller manual
  deliver — под существующим lock до evidence/ack/storage. Точный 409 и
  no-store; лог с ролью и кодом без новых полей. Guard, DTO, lock,
  СДЭК/ship/replay/read не менялись.
- Проверки на изолированной PG18 `C.utf8`: route DB 24/24 (включая
  MG-BUYER-409, MG-SELLER-409 files off/on, MG-REPLAY обеих ролей);
  guard 5/5; shared contract 44/44; полный `pnpm verify` — exit 0
  (api 457, shared 172, web 339); strict OpenSpec 11/11; `git diff
  --check` — exit 0. Code+tests от `5c577ee` — 293 additions.
- Историческая запись: независимая проверка/ревью и merge train на тот
  момент; #129 merged `9f8b300`; Task 2 — далее по плану.
  Реальная конфигурация/флаги, Web/UI и #128 не менялись.
- Историческая запись: push/merge/PR на тот момент не выполнялись; #129 и #131 merged позже.
