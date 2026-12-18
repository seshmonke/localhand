# Review — S5-1a-a7a (retention/erasure/audit FK policy)

> Task `S5-1a-a7a` · change `08-order-lifecycle` (A7a) · Tier T2
> (миграция/FK/аудит/PII) · branch `task/S5-1a-a7a-retention` ·
> base `origin/main` `d4afa36` · head `d4afa36` + dirty worktree
> (worker did not commit) · PR: #164 · reviewer not author ·
> 2026-12-18 · links:
> [brief](../sprints/5/tasks/S5-1a-a7a/brief.md) ·
> [report](../sprints/5/tasks/S5-1a-a7a/report.md) ·
> [handoff](../sprints/5/tasks/S5-1a-a7a/handoff.md) ·
> [evidence](../sprints/5/tasks/S5-1a-a7a/evidence/) ·
> [spec](../../openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md) ·
> [tasks A7a](../../openspec/changes/08-order-lifecycle/tasks.md#L82-L84) ·
> [DoD](../../docs/quality/dod.md) ·
> [threat model](../../docs/quality/threat-model.md).

**Вердикт: APPROVE.** P0/P1/P2 нет. P3 (не блокируют): устаревшая
строка «A7a owner OPEN» в связанном runbook, исторические `cascade`/
«не в коде сейчас» в design change 08, проверочный SQL в runbook
предполагает buyer, остаточный `CASCADE` у `delivery_id`.

## Проверка AC

- **AC-1 (миграция 0008):** выполнено.
  `apps/api/drizzle/0008_order_lifecycle_retention.sql:1-9` — ровно
  три `DROP CONSTRAINT`/`ADD CONSTRAINT` для
  `order_manual_evidence_order_id_orders_id_fk`,
  `order_status_events_order_id_orders_id_fk`,
  `order_terms_acknowledgments_order_id_orders_id_fk` → `ON DELETE restrict
  ON UPDATE no action`. DML, удаления данных и enum нет. `0007` не
  изменён (`git status`: только journal/schema/threat-model + untracked
  новые файлы). Контрактные имена FK сохранены.
- **AC-2 (schema/meta):** выполнено. `apps/api/src/db/schema.ts:370,402,458`
  — три `order_id` `onDelete: "restrict"`; `actor_user_id`/`user_id`
  остаются `restrict`. `_journal.json` получил idx 8 (tag совпадает с
  файлом), `0008_snapshot.json.prevId` = id `0007_snapshot.json`;
  сравнение snapshot 0007→0008 даёт ровно 3 отличия `onDelete:
  "cascade" → "restrict"`. `04-targeted-suite.txt`: targeted trio 8/8 (retention +
  migration 0007 + audit) exit 0; migration-тест 0007 применяет
  temp-копию 0000–0007 и зелёный.
- **AC-3 (TDD RED→GREEN):** выполнено. RED
  `evidence/01-red-retention.txt`: exit 1, 3 failed/1 passed —
  `confdeltype` трёх `order_id` = `c` вместо `r`, `DELETE FROM orders`
  разрешён (и в сценарии анонимизации PII), ошибка в
  `expectFkDeleteRejected` (`:59`). Честно: тест удаления user проходил
  до миграции, т.к. `actor_user_id`/`user_id` уже были `RESTRICT` в
  0007 (report:42-44, handoff:72-74). GREEN
  `03-green-retention.txt`: 4/4, exit 0. Тест
  `apps/api/src/orders/order-lifecycle.retention.db.test.ts`:
  - `:194-209` проверяет `confdeltype='r'` по шести именованным FK
    (три `order_id` + `actor_user_id`/`user_id`);
  - `:211-224` `DELETE FROM orders` отклоняется, полный снимок
    audit/evidence/ack (`SELECT *`) неизменен;
  - `:226-238` `DELETE FROM users` (actor и buyer) отклоняется, снимок
    неизменен;
  - `:240-300` анонимизация `users.phone`, `orders.buyer_phone/comment`,
    `order_deliveries.recipient_*` проходит, полный снимок событий/
    evidence/ack неизменен (count 2/1/2), повторный delete order
    отклоняется.
  Приём кода `23001|23503` (test:60) не ослабление: PostgreSQL 18 для
  `ON DELETE RESTRICT` возвращает `23001` (`payments.schema.db.test.ts:344`
  ожидает то же), общий FK-класс `23503` — из brief AC-3; причина
  зафиксирована в report:118-121 и ADR:86-88, а `confdeltype='r'`
  пришпилен отдельно. Тавтологии нет: при успешном delete `error`
  undefined и assertion падает. Ревьюер независимо перепрогнал
  targeted-тест на `localhand_test`: 4/4, exit 0.
- **AC-4 (ADR):** выполнено. `docs/stack/adr/0008-order-lifecycle.md`
  фиксирует решение владельца 18.12.2026: бессрочно в MVP без
  числового TTL, erasure PII = анонимизация без удаления audit,
  FK `RESTRICT`/no cascade, `0007` не редактируется, юридический срок
  — внешний гейт owner/legal до live/public (ADR:31-33,47-51,142-143;
  `legal ... OPEN` явно). Manual delivery-часть без выдуманных условий:
  сроки «7 дней/3 месяца/10 дней», 3 обязательных scope, TTL 10/5 мин,
  key `manual-evidence/{orderId}/{uuid}`, «без 24h hold» совпадают с
  `spec.md:188-216,280-303` и `design.md:140-154,351-355`; A2b
  упомянут как отдельный gate (`tasks.md:44-47`). Ссылки на файлы
  существуют.
- **AC-5 (runbook):** выполнено.
  `docs/stack/runbooks/order-lifecycle-retention.md`: политика
  (бессрочно, без автоудаления, `retention_until`/`deleted_at` не TTL),
  исполнитель ops/owner без прод-доступа агентов, запрет hard delete/
  обхода FK/ручного удаления связанных строк, процедура анонимизации в
  транзакции с проверочными SQL, evidence/S3 export/delete по
  `manual-evidence-storage.md`, проверочные запросы `confdeltype` и
  снимков, юридический гейт **OPEN** (runbook:182-192). Числовых сроков
  хранения не выдумано.
- **AC-6 (threat model):** выполнено точечно. Diff
  `docs/quality/threat-model.md` — один hunk `+7` строк: только пункт
  `A7a` в списке проверок 08 (`:289-296`) со ссылками на
  retention DB-тест, ADR 0008 и runbook; остальной файл не тронут.
- **AC-7 (проверки):** выполнено. `evidence/05-verify.txt` и
  независимый `orchestrator-verify.txt`: exit 0, API 515/515, web
  404/404, shared 218/218, i18n 4/4, openspec `--all --strict` 12/12,
  `check:public` 1746 tracked clean, `check:i18n` 0 findings.
  Prettier на всех owned-файлах перепрогнан ревьюером — exit 0;
  `git diff --check` чист. Size: 313 additions code+tests
  (schema 3 + SQL 9 + test 301) ≤ 1200; docs/ADR/runbook и generated
  snapshot не входят в code+tests. Существующие тесты не изменялись и
  не ослаблялись.
- **AC-8 (doc change/drift):** выполнено.
  `No spec change: поведение API/UI не меняется, фиксируется
  утверждённая политика хранения и FK.` в report/handoff.
  `openspec/specs/`, `tasks.md`, state/board/README/sprint/events,
  чужие task-папки не тронуты.

## T2-гейты, scope, safety

- Scope: только owns — `schema.ts`, `_journal.json`, новый `0008` +
  snapshot, новый DB-тест, ADR, runbook, точечный threat model,
  task-папка `S5-1a-a7a/`. API/UI/контракты/shared/payments/
  зависимости не менялись; миграция 0007 не редактировалась.
- T2: новых ручек/authz/данных нет, рантайм-код не менялся; SLO/логи
  не меняются; threat model обновлён; mutation/SAST/alert/RUM —
  действующее owner-исключение до Q1.0–Q1.6 (brief §9, report:110-111).
  RED-evidence есть; contract/property не затронуты (поведение API не
  меняется). Откат: down SQL — вне A7a по brief (ADR:91-93), миграция
  аддитивна (обратима снятием/пересозданием FK, но возврат к CASCADE
  не рекомендуется).
- Безопасность/PII: тестовые данные вымышленные («Тестовый продавец»,
  «Иван Тестов», `тестовый-телефон-*`, UUID); секретов, реальных ПДн и
  абсолютных локальных путей в новых файлах и task-папке нет — проверено
  правилами `scripts/check-public-repo.mjs` (новые файлы ещё untracked,
  поэтому дополнительный ручной прогон по ним). Прод-доступ агентам не
  даётся (runbook:29-35); ошибки БД не логируются с PII.
- A11y/perf: UI нет, неприменимо; новых зависимостей и бандла нет.

## Findings

- **P0:** нет.
- **P1:** нет.
- **P2:** нет.
- **P3-1 — drift в связанном runbook.**
  `docs/stack/runbooks/manual-evidence-storage.md:46` всё ещё говорит
  «Objects retained per order policy (A7a owner OPEN)», хотя решение
  владельца 18.12.2026 зафиксировано в ADR 0008 и retention-runbook.
  Файл вне owns A7a, поэтому не блокер. Действие: оркестратору/владельцу
  заменить строку ссылкой на ADR 0008 + `order-lifecycle-retention.md`.
- **P3-2 — исторические `cascade` и «не в коде сейчас» в design 08.**
  `openspec/changes/08-order-lifecycle/design.md:325,338,345` описывают
  `order_id FK orders cascade` (это схема 0007, исторически верно) и
  `:363` «фиксируется в runbook/ADR, не в коде сейчас» — после 0008
  код/БД уже `RESTRICT`. Owns A7a не включал design.md (только
  ADR/runbook/threat model), поэтому не блокер; при закрытии A7a/change
  08 оркестратору стоит добавить ссылку на 0008/ADR (или пометку
  «миграция 0008 меняет на RESTRICT»).
- **P3-3 — проверочный SQL в runbook предполагает buyer.**
  `docs/stack/runbooks/order-lifecycle-retention.md:108-112`: шаг 3
  джойнит `orders o ON o.buyer_user_id = u.id` по `:user_id`; при
  анонимизации продавца/актора (его `users.phone` тоже анонимизируется
  шагом 2) запрос вернёт 0 строк, и проверка телефона пользователя не
  сработает. Действие: добавить отдельный `SELECT id, phone FROM users
  WHERE id = :user_id` или уточнить, что `:user_id` — покупатель.
- **P3-4 — остаточный `CASCADE` у `order_manual_evidence.delivery_id`.**
  `apps/api/src/db/schema.ts:403-405`: `delivery_id` → `order_deliveries`
  остаётся `ON DELETE CASCADE` (вне AC-1: менялись только три
  `order_id`). Прямой `DELETE FROM order_deliveries` удалил бы строки
  evidence metadata; runbook:47-48 это запрещает, а удаление заказа
  блокируется тремя `RESTRICT`. Действие: при будущем PBI о hard delete
  доставок рассмотреть `RESTRICT` и для `delivery_id`.
- **P3-5 — формулировка AC-3 vs SQLSTATE.** AC-3 говорит `23503`, тест
  принимает `23001|23503` из-за фактического PostgreSQL 18 (`23001`);
  причина честно записана в report/handoff/ADR, `confdeltype='r'`
  проверяется отдельно. Действие не требуется; при обновлении brief
  можно поправить ожидаемый код.

- **Fix round (head `3b58640`):** P3-1, P3-2, P3-3 (docs: `manual-evidence-storage.md`, `design.md`, seller-scope SQL в runbook) исправлены; P3-4/P3-5 остаются информационными.

## Drift и trace

- Старых имён, будущего как текущего и обещаний теста без ссылки нет:
  `order-lifecycle.retention.db.test.ts` существует и упомянут в
  ADR/runbook/threat model; ссылки на migration/audit-тесты существуют.
  Retention срок везде «бессрочно в MVP», юридический гейт **OPEN**,
  ложных утверждений о закрытии юридического срока нет. P3-1/P3-2 —
  две устаревшие фразы вне owns.
- Trace: task `S5-1a-a7a` → change `08-order-lifecycle` (A7a) → PR:
  #164 (head `3b58640`) → review этот файл →
  `evidence/` (RED/GREEN/targeted/verify/orchestrator-verify/prettier/
  size) → report/handoff `done`. Чекбокс A7a в `tasks.md` и trace в
  state/board — за оркестратором; не тронуты.

## Что проверено ревьюером

- Прочитаны brief, report, handoff, все файлы `evidence/`, design/spec
  08 (Retention/Storage/PII), `tasks.md` A7a, DoD, threat model L4/L8/L11,
  ADR 0008, runbook retention, связанные ADR/runbook (`0003-orders.md`,
  `manual-evidence-storage.md`), `schema.ts`, миграции `0007`/`0008`.
- Сверен `git status`/`git diff` (tracked + untracked), сравнение
  snapshot 0007→0008, id/prevId и journal, отсутствие правок 0007,
  specs, tasks, state/board/README/чужих файлов; проверка новых файлов
  правилами `check-public-repo.mjs`.
- Перепрогнаны: targeted retention DB-тест (4/4, exit 0),
  `prettier --check` на owned-файлах (exit 0), `git diff --check`
  (exit 0). Полный `pnpm verify` ревьюер не перезапускал: опирается на
  `evidence/05-verify.txt` и независимый `orchestrator-verify.txt`
  (оба exit 0, счётчики API 515/web 404/shared 218/i18n 4/strict 12/12).
