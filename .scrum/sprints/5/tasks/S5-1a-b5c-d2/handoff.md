# Handoff: Task S5-1a-b5c-d2 — B5c controls + D2 concurrency/scope-lost

> **Context:** `status: done` · `updated: 2026-12-18` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-1a-b5c-d2` · `change: 08-order-lifecycle` ·
> links: [brief](brief.md) · [report](report.md) ·
> [evidence](evidence/) · [b5c-controls](evidence/b5c-controls.md)

## Read-back до первой правки

«Понял: закрываю B5c controls и D2 DB-concurrency/authz для
`08-order-lifecycle`: детерминированный `MG-SELLER-SCOPE-LOST` (advisory lock
в отдельной сессии, смена владельца магазина, `404 not_found` до
delivery/storage/записей), D2 concurrency (buyer+seller deliver, ship vs
deliver, payment webhook race, CDEK mock not called), аудит карты
`spec-r3.md` с добавлением только реально недостающих controls, обновление
проверок 08 в `docs/quality/threat-model.md`, evidence/report/handoff.
Делаю: read-back → новые controls в `order-lifecycle.route.db.test.ts` и
`payments.flow.db.test.ts` (только при необходимости), negative controls,
targeted tests, `pnpm verify`, prettier/diff-check, `evidence/b5c-controls.md`,
report/handoff.
Не трогаю: production-код без реального RED-дефекта, `openspec/specs/`,
`tasks.md`, чужие task-папки, state/board/README/sprint/events, миграции,
схему, зависимости, UI/shared-контракты.
Стоп-условие: тест требует production-изменения шире минимального дефекта
или правки контрактов/спеки/схемы; нельзя ослабить существующие тесты;
>1200 additions без split; 3 неудачи; нужно решение владельца/Architect —
стоп и запись в report/handoff.»

## Сделано

- Файлы:
  - `apps/api/src/orders/order-lifecycle.route.db.test.ts` — B5c/D2 controls
    (`MG-SELLER-SCOPE-LOST*`, `D2-BUYER-SELLER-DELIVER`,
    `D2-SHIP-DELIVER-RACE`, `D2-CDEK-MOCK-NOT-CALLED`, `MG-AUTH-FIRST`,
    `MG-TRANSPORT-FIRST`, `MG-LIMIT-FIRST`, `MG-STRICT-BEFORE-SCOPE`,
    `MG-BUYER-FOREIGN`/`MG-SELLER-FOREIGN`, `MG-SELLER-NOT-SHIPPED`,
    `MG-REPLAY-STRICT-SCOPE`, `MG-CDEK-BUYER`/`MG-CDEK-SELLER`/
    `MG-CDEK-SELLER-OPTIONAL`, `MG-UPLOAD-*`/`MG-PREVIEW-*`,
    `MG-BUYER-409` provider/status).
  - `apps/api/src/payments/payments.flow.db.test.ts` —
    `D2-PAYMENT-WEBHOOK-RACE` (webhook vs deliver/ship, repeat/late no-op).
  - `docs/quality/threat-model.md` — проверки 08 (B5c/D2 → L4/L4c/L8).
  - `.scrum/sprints/5/tasks/S5-1a-b5c-d2/evidence/` — `b5c-controls.md`,
    `targeted-tests.txt`, `verify.txt`, `format-diff-check.txt`, `nc-1..4`.
- Коммит: нет (запрещено условием задачи); ветка `task/S5-1a-b5c-d2`,
  base `origin/main` `4231bb2`.
- PR: нет (не создавался).
- Production-код: не менялся (`git diff -- apps/api/src/orders/
  order-lifecycle.service.ts apps/api/src/orders/order-lifecycle.manual-gate.ts`
  пуст); дефектов не найдено.
- Evidence: [evidence/](evidence/) · [b5c-controls.md](evidence/b5c-controls.md)

## Fix round 1 (P3 docs, после ревью APPROVE)

- Изменены только документы: `evidence/b5c-controls.md` (CFG.2, CARRIER.1,
  OBS.1), `docs/quality/threat-model.md` (OBS/CARRIER/ссылка на матрицу),
  `report.md`/`handoff.md`.
- Тесты и production-код не менялись; коммитов нет.
- Проверки: `prettier --check` изменённых md — exit 0; `git diff --check` —
  exit 0 (`evidence/format-diff-check.txt`). Полный `pnpm verify` не
  перезапускался: тесты/код не менялись (`evidence/verify.txt` — предыдущий
  exit 0).
- Статус: done; ожидает координатора/ревьюера.

## Осталось

- Следующий шаг: ревью не-автора / независимый `pnpm verify` координатора,
  затем PR/merge по процессу (не этим worker).
- Что не делать: не менять `tasks.md`/`specs`/state/board; не дублировать
  существующие MG/ACK/SELLER/B6 controls.
- Зависимости/блокеры: нет.

## Грабли

- `DELIVERY_PROVIDER=fake` + `DELIVERY_QUOTE_SECRET` в route DB test
  выставляются в `beforeAll` до dynamic import `app.js` и восстанавливаются в
  `afterAll`: `D2-CDEK-MOCK-NOT-CALLED` шпионит реальный module-level fake
  provider, а не null.
- `assertScopeLost` держит `FOR UPDATE` на delivery-строке в отдельной сессии:
  если retry scope-lost прочитает delivery, тест зависнет до `withDeadline`;
  так детерминированно доказывается «404 до чтения delivery».
- У seller может быть только один shop (`shops_seller_id_unique`), поэтому
  новый владелец в фикстуре — seller без shop (`createBareSellerId`).
- `payments.flow.db.test.ts` проверяет обе допустимые сериализации
  webhook/ship: условия в тесте ветвятся по статусу ship-ответа; не заменять
  на фиксированный порядок.

## Проверки

| Команда | Exit | Результат |
| --- | ---: | --- |
| targeted `vitest run` (route + manual-gate + payments) | 0 | 3 files passed, 125 tests passed ([targeted-tests.txt](evidence/targeted-tests.txt)) |
| `DATABASE_URL_TEST=postgres://localhand@127.0.0.1:55482/localhand_test pnpm verify` | 0 | all gates green; api 538, shared 218, web 404, i18n 4; openspec 12 passed ([verify.txt](evidence/verify.txt)) |
| `prettier --check` + `git diff --check` | 0 | formatted; diff clean; size code+tests 1041 additions ≤ 1200 ([format-diff-check.txt](evidence/format-diff-check.txt)) |
| `openspec validate --all --strict` | 0 | 12 passed, 0 failed (в составе verify) |

## Открытые треды

- `#task-S5-1a-b5c-d2`: закрыт для worker; ожидает координатора.
- `#spec`: нет (No spec change).
- Review: ожидает ревьюера.

## Doc change

- Host-файл: `docs/quality/threat-model.md` (проверки 08 — B5c/D2 ссылки
  L4/L4c/L8), `evidence/b5c-controls.md` (матрица AC). OpenSpec:
  `No spec change: поведение уже в main; добавлены verification/concurrency
  controls`.

## Read-back получателя

«Понял: … Делаю: … Не трогаю: …» — ожидает координатор/ревьюер.
