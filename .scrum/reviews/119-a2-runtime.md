# Review: PR #119 — S5-1a-A2 lifecycle runtime (final)

> **Context:** `status: approved` · `updated: 2026-11-30` ·
> `owner: scrum-reviewer (не автор)` · `sprint: 5` · `task: S5-1a-a` ·
> `change: 08-order-lifecycle` · `tier: T2` ·
> `base: main@11886a4` · `head: task/S5-1a-a2-clean@b19cb56` ·
> links: [PR #119](https://github.com/seshmonke/localhand/pull/119) ·
> [brief](../sprints/5/tasks/S5-1a-a/brief.md) ·
> [report](../sprints/5/tasks/S5-1a-a/report.md) ·
> [handoff](../sprints/5/tasks/S5-1a-a/handoff.md) ·
> [evidence](../sprints/5/tasks/S5-1a-a/evidence/) ·
> [spec](../../openspec/specs/order-lifecycle/spec.md) ·
> [design](../../openspec/changes/archive/2026-12-18-08-order-lifecycle/design.md) ·
> [DoD](../../docs/quality/dod.md)

## Вердикт

**APPROVE.** P0 — 0; **P1 — 0**; P2 — 0; P3 — 3.

P1 size закрыт owner tolerance 1000±200 (800–1200): A2 **1044**
additions, A1 1121 — оба в окне; `size-exception.md` обновлён,
PR body ссылается на артефакт. Предыдущие P1/P2 закрыты: RED-логи
state/files/env/audit/payments/guards, retry/saveProviderResult-тесты,
trace #119, threat model A1/A2, guard'ы P3.1–P3.8, deliver error table.
`pnpm verify` на head: exit 0, API 422, 0 skipped. P3 — только
evidence-гигиена и non-vacuity property; merge не блокируют.

## Закрытие P1/P2

| Пункт | Доказательство | Статус |
|---|---|---|
| P1 size | A2 1044 additions, A1 1121; owner tolerance 800–1200 (`size-exception.md:3-8`, `size-a2.txt`); PR body link | **closed** |
| P1.1 RED | `red-state.txt` (state/files/env), `red-audit.txt` (abort), `red-payments.txt` (3 gates), `red-guards.txt` (canceled/failed, seller_reported, unknown action/files); exit 1 expected | **closed** |
| P1.2 A6 | `payments.flow.db.test.ts`: retry shipped/delivered → 409; race create→shipped/delivered → rejected/failed; provider not called; 34/34 | **closed** |
| P2.1 trace | #119 / `task/S5-1a-a2-clean` / A1 95298284; старых #117/`a2-runtime-v2`/`9cc4604`/`13614ba` нет | **closed** |
| P2.2 threat | `docs/quality/threat-model.md:222-226,276-296` A1/A2 implemented; report/handoff/PR body синхронизированы | **closed** |
| P2.3 guards | `order-lifecycle.state.ts:93-95,152-159` canceled/failed → 409, seller_reported; тесты | **closed** |
| P2.4 audit `_test` | `order-lifecycle.audit.db.test.ts:6-19` guard до TRUNCATE | **closed** |
| P3.6 deliver errors | `openspec/.../design.md:176` — `shipment_required` для manual seller deliver без `seller_reported`/трека; код/тест/док согласованы | **closed** |

## P3 (не блокируют)

1. **Size-числа в доках отстают на 13 строк:** `size-exception.md:5`,
   `report.md:15`, `handoff.md:13`, `a2-clean-pr-body.md:9` — A2
   **1031**; на `b19cb56` фактически **1044** additions (property test
   +13). 1044 в tolerance 1200; обновить числа/head `b19cb56` или
   пометить 1031 как снимок `be6665f`.
2. **Final verify evidence не с точным head:**
   `a2-clean-verify-final.txt:20` — «1150 tracked»; на `b19cb56`
   `git ls-files` = **1152** (добавлены `red-guards.txt`, `size-a2.txt`
   после снятия лога). Тестовые числа 422/287/170/4 и 0 skipped
   совпадают; перегенерировать final-лог после добавления evidence.
3. **Property non-vacuity:**
   `order-lifecycle.state.property.test.ts:64-102` проверяет код
   ошибки/timestamp/replay, но реализация «всё reject» пройдёт
   (reject-ветка принимает любой известный код). Unit-тесты покрывают
   допустимые переходы; для P3.4 добавить positive property/пример
   хотя бы одного валидного ship/deliver.

## Drift-проверка

- **Старые имена:** #117/`a2-runtime-v2`/`9cc4604`/`13614ba` в
  task-доках не найдены; trace #119/`b19cb56` — **OK**.
- **Будущее как текущее:** threat model и report/handoff — A1/A2
  implemented; API/UI/D5 — plan; **OK**.
- **Обещание теста без ссылки:** RED-логи привязаны; P3 guard RED —
  `red-guards.txt`; **OK**.
- **`No doc change`:** openspec/specs не менялись; `openspec validate`
  11/11; C2/11 не затронуты; A1 duplicate/API-UI нет — **OK**.
- **Size:** 1044 additions в owner tolerance 800–1200 — **OK**.

## Проверки (команды и exit)

| Команда / проверка | Exit | Результат |
|---|---:|---|
| `DATABASE_URL_TEST=<local-pg18-test-db> pnpm verify` @ `b19cb56` | **0** | API 48/**422**, web **287**, shared **170**, i18n **4**, skipped **0**; check:public **1152**/0; openspec **11/11** |
| `pnpm openspec validate 08-order-lifecycle --strict` | **0** | valid |
| `pnpm check:i18n` | **0** | baseline 0; 657 keys / 652 usages |
| targeted: audit/state/property/files/env/payments (6 files) | **0** | **100/100** |
| `git diff --check 11886a4...HEAD` | **0** | чисто |
| `gh pr checks 119` | — | `verify` pass; `review-gate` fail (нет label `reviewed`/APPROVE) |
| size `11886a4..b19cb56` | — | **1044 additions** code+tests (A1 1121); в tolerance 800–1200 |
| RED evidence | 1 | `red-state`/`red-audit`/`red-payments`/`red-guards` exit 1 — ожидаемо |

## Trace AC → evidence

| AC | Код/тест | Итог |
|---|---|---|
| A2b files gate/default/AV/unknown type | `manual-evidence.files.test.ts` 5/5; allowlist track/handover, unknown → 400, env false | PASS |
| A4 state machine/guards/property | `order-lifecycle.state.test.ts` + `.property.test.ts`; canceled/failed, seller_reported, assertNever | PASS (P3.3) |
| A5 audit RETURNING/abort/reset/`_test` | `order-lifecycle.audit.db.test.ts` 3/3; RED abort | PASS |
| A6 create/retry/save/late webhook | `payments.flow.db.test.ts` 34/34; 409/unchanged | PASS |
| verify / validate / i18n / size | см. таблицу | PASS |

## Что не проверялось

- A11y/perf: UI/маршрутов нет — N/A; SLO/логи — B (owner exception
  Q1.0–Q1.6).
- Authz/IDOR: новых ручек нет; B сохраняет scoped-чтение, 404 до lock,
  endpoint-роль, 401/404/429/no-store.
- Прод-данные/секреты не читались; код не правился, merge не
  выполнялся.
