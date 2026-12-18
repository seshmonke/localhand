# Handoff: Task S5-1a-c4 — C4 seller ack wording and policy rotation

> **Context:** `status: active` · `updated: 2026-12-18` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-1a-c4` · `change: 08-order-lifecycle` ·
> links: [brief](brief.md) · [report](report.md) · [evidence](evidence/)

Durable-путь: `.scrum/sprints/NN/tasks/<id>/handoff.md`. Worktree, ветка и
чат — runtime; после merge они исчезают, этот файл остаётся.

## Read-back (до первой правки)

«Понял: владелец согласовал 18.12.2026 новую формулировку seller
acknowledgment; нужно заменить только значение `admin.deliver.manual.ackLabel`,
поднять draft-пару `SELLER_ACK_POLICY` до version `2026-12-18-seller-ack`
и hash `20c02673d2fba4f9be35737189e051591ab6a3e9de5896791e279ada17de8ae1`,
обновить тесты и фикстуры 1:1, провести аудит остальных требований C4 по
существующим тестам и подготовить evidence для Copywriter review.

Делаю: правлю только `owns:` — значение `ackLabel` в `ru.ts`, пару и
комментарий в `terms-policy.ts`, тесты `terms-policy.test.ts`,
`contracts/order.test.ts`, literal `SELLER_POLICY` в
`order-lifecycle.route.db.test.ts` (без `LEGACY_*`), ackLabel в
`AdminDeliveryCard.test.tsx` и `AdminOrdersPage.test.tsx`, e2e/прочие
literal-поиски; пишу `evidence/c4-audit.md`, slop/motif evidence,
запись в `docs/design/copy-decisions.md`; гоняю targeted tests и
`pnpm verify`; заполняю `report.md`/`handoff.md`/`evidence/`.

Не трогаю: ключи и другие тексты `ru.ts`, production-код API/UI (кроме
значения `ackLabel`), `LEGACY_*` фикстуры, `openspec/specs/`,
`openspec/changes/.../tasks.md`, миграции, state/board/README/sprint/
events, чужие task-папки, `.scrum/reviews/` (артефакт создаёт reviewer).

Стоп-условие: нужно менять другие ключи/тексты или production-логику;
тест выявляет расхождение spec/UI помимо согласованной строки; нужно
менять контракты/миграции/спеку вне owns; 3 неудачи; тест не падает по
ожидаемой причине; ослабление тестов — стоп и сообщение координатору.»

## Сделано

- Файлы:
  - `packages/i18n/src/resources/ru.ts` — `admin.deliver.manual.ackLabel`
    (только значение, точная согласованная строка, 252 символа).
  - `packages/shared/src/terms-policy.ts` — `SELLER_ACK_POLICY`
    (`2026-12-18-seller-ack`, SHA-256 `20c02673…ae1`), комментарий
    (owner-approved 18.12.2026; legal review D5; не оферта).
  - `packages/shared/src/terms-policy.test.ts`,
    `packages/shared/src/contracts/order.test.ts` — тесты/фикстуры 1:1,
    отклонение прежней synthetic-пары, hash/252.
  - `apps/api/src/orders/order-lifecycle.route.db.test.ts` — только
    literal `SELLER_POLICY`; `LEGACY_*` не тронуты.
  - `apps/web/src/components/admin/AdminDeliveryCard.test.tsx`,
    `apps/web/src/pages/AdminOrdersPage.test.tsx` — ackLabel 1:1, hash/252
    тест.
  - `docs/design/copy-decisions.md` — запись 2026-12-18, owner Copywriter,
    `applied`.
  - `evidence/c4-audit.md`, `evidence/copy-review-request.md`, slop/motif,
    RED/GREEN, verify, prettier, diff-check, size.
- Коммит: нет (по правилам задачи).
- PR: нет (по правилам задачи).
- Evidence: [evidence/](evidence/), [report.md](report.md).
- Повторный проход по ревью (evidence-only): `evidence/c4-audit.md` —
  API DB ссылки пересчитаны на head `3444a34`; добавлены head числа и
  `evidence/14-head-targeted-api-db.txt`; T2 evidence contract записан.

## Осталось

- Следующий шаг: повторная проверка reviewer после исправления P2
  (`c4-audit.md`); Copywriter review не-автора —
  `.scrum/reviews/S5-1a-c4-copy.md` (APPROVE); оркестратор независимо
  прогоняет `pnpm verify`; далее review PR/merge.
- Что не делать: не менять другие тексты/ключи `ru.ts`, не трогать
  `LEGACY_*`, `openspec/specs/`, `tasks.md`, state/board/README/sprint/
  events, чужие task-папки; не архивировать change 08; не публиковать
  оферту.
- Зависимости/блокеры: нет; legal review D5 и публикация оферты — OPEN.

## Грабли

- `node:crypto` не типизирован в `packages/shared/tsconfig.json` —
  hash/252 тест размещён в web-тесте (`AdminDeliveryCard.test.tsx`) через
  Web Crypto; shared-тест проверяет пару и отклонение прежней пары.
- e2e импортирует `SELLER_ACK_POLICY` из shared — литералов старой пары
  в e2e не было, правки не потребовались.
- `LEGACY_SELLER_POLICY` в API DB-тесте оставлен исторической фикстурой.

## T2 evidence contract

- Threat model не менялся — новых ручек/данных нет; contract/property-тесты
  обновлены (`terms-policy.test.ts`, `contracts/order.test.ts`); SLO/логи не
  меняются; mutation/SAST/alert/RUM — действующее owner-исключение до
  Q1.0–Q1.6, field RUM — до публичного запуска
  (`docs/quality/methodologies.md:194-203`).

## Проверки

| Команда | Exit | Результат |
|---|---:|---|
| Shared targeted (`terms-policy.test.ts`, `contracts/order.test.ts`) | 0 | 55 passed ([04](evidence/04-green-shared.txt)) |
| Web targeted (`AdminDeliveryCard.test.tsx`, `AdminOrdersPage.test.tsx`) | 0 | 133 passed ([05](evidence/05-green-web.txt)) |
| API route DB (`order-lifecycle.route.db.test.ts`, head `3444a34`) | 0 | 64 passed ([14](evidence/14-head-targeted-api-db.txt)); pre-rebase GREEN 47/47 ([06](evidence/06-green-api-db.txt)) |
| `DATABASE_URL_TEST=… pnpm verify` (head `3444a34`) | 0 | exit 0; shared 219, i18n 4, web 405, API 538, openspec 12/12 strict ([orchestrator-verify.txt](evidence/orchestrator-verify.txt)); worker pre-rebase [10](evidence/10-verify.txt) |
| `prettier --check` (8 files) | 0 | pass ([11](evidence/11-prettier-check.txt)) |
| `git diff --check` | 0 | clean ([12](evidence/12-diff-check.txt)) |

## Открытые треды

- `#task-5`: нет.
- `#spec`: нет (No spec change).
- Review: `.scrum/reviews/S5-1a-c4-copy.md` (APPROVE); `.scrum/reviews/S5-1a-c4.md`
  — P2 evidence-only исправлен, ожидается re-check; запрос —
  [copy-review-request.md](evidence/copy-review-request.md).

## Doc change

- Host-файлы: `docs/design/copy-decisions.md`, комментарий
  `packages/shared/src/terms-policy.ts`.
- OpenSpec: `No spec change: UI-текст и draft-пара версии/hash; поведение
  статусов не меняется`.

## Read-back получателя

«Понял: … Делаю: … Не трогаю: …» — ожидается от reviewer/координатора.
