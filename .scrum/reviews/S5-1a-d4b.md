# Review: S5-1a-d4b — D4 browser e2e residual (CDEK confirm, foreign 404, history, evidence retry)

> **Context:** `status: reviewed` · `updated: 2026-12-18` ·
> `reviewer: независимый ревьюер (не автор)` · `sprint: 5` ·
> `task: S5-1a-d4b` · `tier: T2-путь, tests/evidence only` ·
> `change: 08-order-lifecycle` (D4 residual) ·
> `branch: task/S5-1a-d4b-browser` · `base: 1535864` ·
> `head: рабочее дерево без коммитов (local only)` ·
> `PR: none pre-PR` ·
> links: [brief](../sprints/5/tasks/S5-1a-d4b/brief.md) ·
> [report](../sprints/5/tasks/S5-1a-d4b/report.md) ·
> [handoff](../sprints/5/tasks/S5-1a-d4b/handoff.md) ·
> [evidence](../sprints/5/tasks/S5-1a-d4b/evidence/) ·
> [spec](../../openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md) ·
> [tasks 08](../../openspec/changes/08-order-lifecycle/tasks.md) ·
> [threat model](../../docs/quality/threat-model.md)

**Вердикт: APPROVE.** P0/P1/P2 нет; блокирующих нет. Есть 4 P3
(док-уточнения/наблюдения, не блокируют).

## 1. Итог

- Диф: только новый `apps/web/e2e/order-detail-lifecycle-residual.spec.ts`
  (443 строки), точечный D4-пункт `docs/quality/threat-model.md` (+11/-4)
  и task-папка. Production/API/shared/`ru.ts`/миграции/`openspec/specs/`/
  `tasks.md`/state/board/README/зависимости не тронуты (проверено
  `git status --porcelain` и diff против `origin/main`).
- AC-1..6 закрыты, evidence проверено по файлам; GREEN независимо
  перепроверен ревьюером в этом worktree: Vite dev :5173 с
  `VITE_BUYER_CONFIRM_DELIVERED_ENABLED=true` + `LIFECYCLE_UI_FLAGS=on
  pnpm --filter @localhand/web exec playwright test
  e2e/order-detail-lifecycle-residual.spec.ts` → exit 0, **6 passed
  (8.9s)**.
- T2-гейты: новых ручек/DTO/данных/миграций нет; контракты/property/SLO
  не менялись; threat model D4-строка обновлена; owner-исключение
  mutation/SAST/RUM зафиксировано в threat model (owner 27.11.2026) и
  унаследовано D4-срезом. Test-after/ослабления тестов/CI нет:
  production-кода в слайсе нет, negative control RED для flags-on
  доказан.

## 2. AC и доказательства

| AC | Проверка | Результат |
|---|---|---|
| AC-1 новые сценарии | `order-detail-lifecycle-residual.spec.ts`: 6 тестов — CDEK delivered two-step (первый клик без POST, фокус «Да, получил», пустой POST `/api/orders/4242/deliver` `bodyLength:0`/без `content-type`, после ответа `delivered` регион/кнопки исчезают, refetch order+events); `in_transit` (подсказка с `aria-live=polite`, кнопок/POST нет); DOM history (`<ol>`, 2 `<li>`, `<time datetime>` с точными значениями, порядок paid→shipped→delivered, роли Продавец/Покупатель, нет утечки id/phone); foreign buyer `/orders/4242` 404 и seller `/admin/orders/4242` 404 (только GET detail, нет данных/регионов/действий); manual evidence retry (500→ошибка+«Повторить»→200, «Квитанция»/«Трек», ровно 1 https-preview link, `evidenceReads=2`, чистый DOM, нет запросов к `files.example.test`/`/manual-evidence/\d+/`). Route stubs соответствуют контрактам (`ManualEvidenceReadSchema` strict, `OrderStatusEventSchema`); сеть guard `network.foreign=[]` и точный список GET в 404-тестах. | pass |
| AC-2 реальный прогон | GREEN flags-on Vite :5173 + Chromium: 6/6, exit 0 ([run](../sprints/5/tasks/S5-1a-d4b/evidence/e2e-residual-run.txt), [exit](../sprints/5/tasks/S5-1a-d4b/evidence/e2e-residual-exit.txt), [summary](../sprints/5/tasks/S5-1a-d4b/evidence/e2e-residual-summary.md)); negative control flags-off Vite + `LIFECYCLE_UI_FLAGS=on`: exit 1, 2 failed по ожидаемой причине (нет региона «Получение», строки 223/276), 4 passed ([red](../sprints/5/tasks/S5-1a-d4b/evidence/red-flags-off-confirm.txt)); default flags-off: 4 passed/2 skipped, exit 0 ([default](../sprints/5/tasks/S5-1a-d4b/evidence/e2e-residual-default-flags-off.txt)). C6/axe не перезапускались — уже в main (C6 `order-detail-a11y.spec.ts` проверяет структуру/axe). | pass |
| AC-3 evidence/отчёт | report/handoff/evidence на месте; UI-stub слой без API/DB указан честно; backend carrier confirm не подменён — `apps/api/src/delivery/delivery.e2e.db.test.ts:453` существует и покрывает ship→buyer confirm only after DELIVERED; preview LCP — D4-срез (`../S5-1a-d4/evidence/preview-lcp-results.json`, файл на месте). | pass |
| AC-4 threat model | Изменён только D4 browser-пункт: добавлены ссылка на новый спек (`:175`, `:267`, `:288`, `:322`, `:354`, `:381` — все строки совпали с тестами) и граница «UI stub / API e2e»; убрано устаревшее «Вне среза: carrier buyer confirm в браузере, 404». 2 хунка в одном пункте. | pass |
| AC-5 verify/prettier/diff/size | `pnpm verify` exit 0; независимый orchestrator-verify exit 0 (API 549, web 433, shared 219, i18n 4, strict 12/12); prettier exit 0; `git diff --check` exit 0; size 443 additions ≤ 1200; существующие тесты/конфиги не менялись. | pass |
| AC-6 doc/spec | Threat model D4-ссылка; `No spec change: tests/evidence only; поведение и флаги по умолчанию не меняются` — подтверждено пустым production-диффом и `openspec validate --all --strict`. | pass |

## 3. Находки

P0 — 0, P1 — 0, P2 — 0.

- **P3 (docs clarity)** — `docs/quality/threat-model.md:435-436`:
  скобка «(manual lifecycle + D4 residual, route stubs без API/DB)»
  грамматически относит «route stubs без API/DB» ко всему D4-срезу,
  включая `lifecycle-flow.spec.ts`, который по D4 report/README работает
  на реальном API/DB. В том же пункте ниже есть уточнение «D4 residual UI
  stub-слой», поэтому чтение не ломает security-вывод. Действие:
  при следующем док-касании переформулировать в «(manual lifecycle;
  D4 residual — route stubs без API/DB)». Не блокирует.
- **P3 (pre-existing drift)** — `docs/quality/threat-model.md:452`:
  «preview-прогон D4/D7 остаётся открытым» — фраза была на main до
  задачи, а D4 report/evidence фиксирует preview LCP D4
  (576/740/924/672 ms, enforced). Проверить у SM/QA, не остался ли
  открытым только D7 preview smoke; действие — док-уточнение вне этого
  слайса (владелец SM/QA). Не введено этим диффом.
- **P3 (docs drift)** — `apps/web/e2e/README.md:82-84`: сказано, что
  CDEK carrier delivered остаётся UI-only stub карточки в
  `delivery-flow.spec.ts` + API e2e; новый спек добавляет UI-stub слой
  buyer confirm. Backend-путь по-прежнему не подменяется, но список
  спеков неполон. Действие: обновить README в следующем док-PR (в owns
  этой задачи README не входил).
- **P3 (наблюдение по силе теста)** —
  `apps/web/e2e/order-detail-lifecycle-residual.spec.ts:429-433`:
  проверка «нет `storageKey`/`sha256`/`actor` в DOM» — это UI-regression
  guard; strict-DTO stub (`ManualEvidenceReadSchema`) таких полей не
  содержит, а серверное отсутствие полей закрыто контрактом и API
  тестами (`order-lifecycle.route.db.test.ts:557`). Сетевой guard
  (`files.example.test`, `/manual-evidence/\d+/`, foreign origin)
  содержателен. Действия не требуется; при желании отразить границу в
  report.

## 4. TDD / ATDD и гейты

- Production-код не менялся → test-after-нарушения нет. RED-evidence:
  flags-off Vite + `LIFECYCLE_UI_FLAGS=on` падает 2 flags-on теста по
  ожидаемой причине (отсутствует регион «Получение», не таймаут/стенд);
  4 response-независимых проходят — тесты не тавтологичны.
- GREEN: 6/6 exit 0, повторено ревьюером независимо (6 passed, 8.9s).
- Default flags-off: 4 passed/2 skipped exit 0 — `test:e2e` не ломается;
  флаги по умолчанию/.env.example не менялись.
- Ослабления тестов/CI/порогов нет: существующие файлы и конфиги не
  тронуты, только новый спек и одна док-строка.

## 5. Безопасность, a11y, perf, откат

- Authz: foreign buyer/seller 404 проверяют отсутствие данных, регионов и
  действий и ровно один GET detail; реальная authz-граница остаётся в
  API тестах; новых ручек нет.
- Секреты/PII: вымышленные данные (`Иван Тестов`, «вымышленный телефон»,
  `files.example.test`, `demo-shop`); абсолютных путей нет (`<worktree>`
  в логах); `check:public` чист; в evidence нет скриншотов/видео.
- A11y: новые проверки фокуса «Да, получил», `aria-live` подсказки и
  списка истории; axe/typography уже в main (C6/C7), UI не менялся.
- Perf: production-бандл не менялся; preview LCP D4 — ссылка на
  `preview-lcp-results.json` (924 ms `/orders/:id`, budget 2500).
- Откат: revert PR; флаги по умолчанию off; миграций/данных нет.

## 6. Drift-проверка

- Старые имена/утверждения: «Вне среза: carrier buyer confirm в
  браузере, 404» удалено и заменено честной границей UI stub vs API e2e
  (`delivery.e2e.db.test.ts:453`).
- Будущее как текущее: нет — report/handoff помечают `local branch, no
  commit/PR`; D6/D7/archive 08 не заявлены; флаги off.
- Обещание теста без ссылки: все ссылки на строки спека и API e2e
  существуют и совпадают; относительные ссылки report/handoff/evidence
  проверены (битых нет).
- `No spec change`: причина указана, подтверждена пустым production-диффом
  и `openspec validate --all --strict` (12/12).
- Trace: task `S5-1a-d4b` → change `08-order-lifecycle` (D4 residual) →
  ветка `task/S5-1a-d4b-browser` @ `1535864` → PR нет (pre-PR по brief) →
  review (этот файл) → evidence в task-папке → report/handoff `done
  (local)`. `tasks.md` D4 не отмечен — запрещено brief'ом; закрытие
  чекбокса/PR/archive — за оркестратором. Разрывов trace в границах
  слайса нет.

## 7. Блокирующие

Нет (0/3).
