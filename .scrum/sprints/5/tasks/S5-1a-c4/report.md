# Report: Task S5-1a-c4 — C4 seller ack wording and policy rotation

> **Context:** `status: active` · `updated: 2026-12-18` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-1a-c4` · `change: 08-order-lifecycle` ·
> links: [brief](brief.md) · [handoff](handoff.md) · [evidence](evidence/)

## Итог для координатора (≤ 10 строк)

- Статус: done в границах worker; Copywriter review не-автора —
  `.scrum/reviews/S5-1a-c4-copy.md` (APPROVE); P2 evidence-only исправлен
  (ссылки API DB пересчитаны на head `3444a34`).
- Что сделано: обновлено только значение `admin.deliver.manual.ackLabel`;
  `SELLER_ACK_POLICY` ротирован на `2026-12-18-seller-ack` + SHA-256
  `20c02673…ae1`; тесты/фикстуры обновлены 1:1; C4-аудит без пробелов.
- PR/commit: не создавались по правилам задачи (worker не коммитит/не пушит).
- Evidence: [evidence/](evidence/), [c4-audit.md](evidence/c4-audit.md),
  [copy-review-request.md](evidence/copy-review-request.md),
  [orchestrator-verify.txt](evidence/orchestrator-verify.txt).
- Блокеры/риски: нет; legal review D5 и публикация оферты остаются OPEN.
- Doc change: `docs/design/copy-decisions.md`, комментарий
  `packages/shared/src/terms-policy.ts`; спека — `No spec change: UI-текст
  и draft-пара версии/hash; поведение статусов не меняется`.

## AC и evidence

| AC | Проверка | Результат | Ссылка |
|---|---|---|---|
| AC-1 | `ru.ts`: только значение `admin.deliver.manual.ackLabel` заменено на точную строку (252 символа), ключ не изменён | pass | `git diff -- packages/i18n/src/resources/ru.ts`; [09](evidence/09-ack-label-hash.txt) |
| AC-2 | `SELLER_ACK_POLICY` version/hash ротированы, комментарий обновлён; тесты 1:1 в shared/contracts/api DB/web; старая пара отклоняется; replay/rotation/legacy зелёные | pass | [01](evidence/01-red-shared.txt), [03](evidence/03-red-api-db.txt), [04](evidence/04-green-shared.txt), [06](evidence/06-green-api-db.txt), [14](evidence/14-head-targeted-api-db.txt); `terms-policy.test.ts:42-64` |
| AC-3 | `evidence/c4-audit.md`: таблица требование → тест file:line → статус; API DB ссылки пересчитаны на head `3444a34`; реальных пробелов нет, новые C4-тесты не добавлялись | pass | [c4-audit.md](evidence/c4-audit.md) |
| AC-4 | Черновик строки и slop/motif evidence подготовлены; решение записано в `copy-decisions.md` (2026-12-18, owner Copywriter, `applied`); ревью-артефакт — `.scrum/reviews/S5-1a-c4-copy.md` (APPROVE) | pass | [07](evidence/07-slop-check.txt), [08](evidence/08-motif-check.txt), [copy-review-request.md](evidence/copy-review-request.md) |
| AC-5 | Targeted tests exit 0 (API route DB на head: 64/64); полный `pnpm verify` на head exit 0 (shared 219, i18n 4, web 405, API 538, strict 12/12); `prettier --check` exit 0; `git diff --check` exit 0; code+tests additions 57 (≤ 1200); evidence без абсолютных путей (`<worktree>`) | pass | [04](evidence/04-green-shared.txt), [05](evidence/05-green-web.txt), [06](evidence/06-green-api-db.txt), [14](evidence/14-head-targeted-api-db.txt), [orchestrator-verify.txt](evidence/orchestrator-verify.txt), [11](evidence/11-prettier-check.txt), [12](evidence/12-diff-check.txt), [13](evidence/13-size.txt) |
| AC-6 | Doc change: `copy-decisions.md`, комментарий `terms-policy.ts`; `No spec change: UI-текст и draft-пара версии/hash; поведение статусов не меняется` | pass | см. diff |

## TDD / ATDD

- RED: новые ожидания сначала добавлены в тесты; до правки production-кода:
  - shared: 2 failed — `SELLER_ACK_POLICY` всё ещё старый, старая пара
    принимается как текущая ([01](evidence/01-red-shared.txt));
  - web: 28 failed — чекбокс не найден по новой строке ackLabel
    ([02](evidence/02-red-web.txt));
  - API DB: 5 failed — seller deliver с новой парой получает 409
    `acknowledgment_required` ([03](evidence/03-red-api-db.txt)).
- GREEN: после обновления `ru.ts` и `terms-policy.ts`:
  - shared terms/contract: 55/55 ([04](evidence/04-green-shared.txt));
  - web AdminDeliveryCard/AdminOrdersPage: 133/133
    ([05](evidence/05-green-web.txt));
  - API route DB: 47/47 pre-rebase ([06](evidence/06-green-api-db.txt));
    на head `3444a34` targeted — 64/64
    ([14](evidence/14-head-targeted-api-db.txt)).
- REFACTOR: тест SHA-256/252 перенесён из shared (нет node-типов в
  packages/shared/tsconfig) в web-тест с Web Crypto; поведение не менялось,
  тесты зелёные.
- ATDD/e2e: e2e импортирует `SELLER_ACK_POLICY` из `@localhand/shared`,
  литералов старой пары в e2e нет — правки e2e не потребовались; браузерный
  e2e не запускался (оркестратор/CI).
- T2 evidence contract: threat model не менялся — новых ручек/данных нет;
  contract/property-тесты обновлены (`terms-policy.test.ts`,
  `contracts/order.test.ts`); SLO/логи не меняются; mutation/SAST/alert/RUM —
  действующее owner-исключение до Q1.0–Q1.6, field RUM — до публичного
  запуска (`docs/quality/methodologies.md:194-203`).

## Изменения

- Файлы:
  - `packages/i18n/src/resources/ru.ts` — значение `ackLabel` (diff только значения).
  - `packages/shared/src/terms-policy.ts`, `terms-policy.test.ts`,
    `contracts/order.test.ts` — ротация пары и тесты.
  - `apps/api/src/orders/order-lifecycle.route.db.test.ts` — только literal
    `SELLER_POLICY`; `LEGACY_*` не тронуты.
  - `apps/web/src/components/admin/AdminDeliveryCard.test.tsx`,
    `pages/AdminOrdersPage.test.tsx` — ackLabel 1:1 + hash/252 тест.
  - `docs/design/copy-decisions.md` — запись решения 2026-12-18.
  - `.scrum/sprints/5/tasks/S5-1a-c4/{report.md,handoff.md,evidence/}`.
- Контракты/схема: публичные DTO/схема не менялись.
- Миграции/откат: не требуются.
- Зависимости: не добавлялись.

## Проверки

| Команда | Exit | Вывод (хвост) |
|---|---:|---|
| `pnpm --filter @localhand/shared exec vitest run src/terms-policy.test.ts src/contracts/order.test.ts` | 0 | 55 passed |
| `pnpm --filter @localhand/web exec vitest run src/components/admin/AdminDeliveryCard.test.tsx src/pages/AdminOrdersPage.test.tsx` | 0 | 133 passed |
| `DATABASE_URL_TEST=… pnpm --filter @localhand/api exec vitest run src/orders/order-lifecycle.route.db.test.ts` (head `3444a34`) | 0 | 64 passed ([14](evidence/14-head-targeted-api-db.txt)); pre-rebase GREEN 47/47 ([06](evidence/06-green-api-db.txt)) |
| `DATABASE_URL_TEST=… pnpm verify` (head `3444a34`) | 0 | exit 0; shared 219, i18n 4, web 405, API 538, openspec 12/12 strict ([orchestrator-verify.txt](evidence/orchestrator-verify.txt)); worker pre-rebase [10](evidence/10-verify.txt) |
| `pnpm exec prettier --check <8 files>` | 0 | All matched files use Prettier code style |
| `git diff --check` | 0 | clean |

## Doc change и drift

- Host-файлы: `docs/design/copy-decisions.md` (решение 2026-12-18,
  owner Copywriter, `applied`); комментарий `packages/shared/src/terms-policy.ts`
  (owner-approved 18.12.2026; legal review D5; не опубликованная оферта).
- Stale claims: в активных тестах/коде нет старой пары/строки; в
  `terms-policy.test.ts` старая пара оставлена только как
  `PREVIOUS_SELLER_POLICY_LITERAL` для проверки отклонения; в API DB-тесте
  `LEGACY_SELLER_POLICY` — историческая фикстура.
- Обещание теста: ссылки на тесты в [c4-audit.md](evidence/c4-audit.md).
- Старые имена/будущее как текущее: none.

## Handoff

- Что осталось: повторная проверка reviewer после исправления P2
  (`c4-audit.md`); оркестратор независимо прогоняет `pnpm verify`;
  ревью/merge/archive — не автор.
- Грабли: `node:crypto` не типизирован в `packages/shared/tsconfig.json`,
  поэтому hash-тест вынесен в web-тест (Web Crypto); `LEGACY_*` и e2e не
  менялись.
- Открытые треды: `#task-5`, `#spec` — нет.
- Следующий шаг: Copywriter review не-автора → review PR → merge.

## Блокеры

- Нет.
