# Handoff: S5-1a-d4b — D4 browser residual

> **Context:** `status: done (local branch, no commit/PR)` · `updated: 2026-12-18` ·
> `owner: scrum-worker` · `sprint: 5` · `task: S5-1a-d4b` ·
> `change: 08-order-lifecycle` · links: [brief](brief.md) ·
> [report](report.md) · [evidence](evidence/) ·
> [D4 slice](../S5-1a-d4/report.md)

Durable-путь: `.scrum/sprints/5/tasks/S5-1a-d4b/handoff.md`. Worktree,
ветка и чат — runtime; после merge они исчезают, этот файл остаётся.

## Read-back (до первой правки)

- **Понял:** задача S5-1a-d4b закрывает остаток D4 change
  `08-order-lifecycle`: новый stub-based Playwright spec
  `apps/web/e2e/order-detail-lifecycle-residual.spec.ts` без API/DB
  покрывает CDEK carrier buyer confirm (two-step, пустой POST,
  read-only, refetch), `in_transit` guard, foreign-order 404 (buyer;
  seller если просто), DOM-историю `<ol>/<li>/<time>` с порядком и
  ролями, retry чтения manual evidence после 500→200 с preview; плюс
  ссылка в D4-срезе `docs/quality/threat-model.md`, реальный прогон
  против Vite dev :5173, evidence/report/handoff.
- **Делаю:** пишу read-back; добавляю новый спек (route stubs, без
  API/DB); при необходимости точечно дополняю shared fixtures без
  ослабления существующих; запускаю Vite :5173 + Playwright Chromium,
  фиксирую exit/summary в `evidence/`; обновляю только D4-строку
  threat model; пишу `report.md`/`handoff.md`, прогоняю
  prettier/diff-check/size и `pnpm verify`.
- **Не трогаю:** production-код `apps/web/src/**` (только при реальном
  RED-дефекте), `apps/api`, `packages/shared`, `packages/i18n/ru.ts`,
  миграции, `openspec/specs/`, `openspec/changes/.../tasks.md`,
  state/board/README/sprint/events, чужие task-папки, зависимости;
  не коммичу, не пушу, не создаю PR/merge, не включаю флаги по
  умолчанию.
- **Стоп-условие:** стек/браузер не запускается и нельзя честно
  зафиксировать pass; нужен production-фикс шире минимального RED;
  конфликт контрактов/дыра в спеке; 3 неудачи подряд; >1200 строк
  code+tests. Тогда — blocker/residual в report, не выдумывать pass и
  не ослаблять тесты.

## Сделано

- `apps/web/e2e/order-detail-lifecycle-residual.spec.ts` (новый, 443
  строки): route stubs без API/DB —
  - CDEK carrier buyer confirm: `/orders/4242` `shipped` + `cdek`
    `delivered` → «Подтвердить получение» → two-step «Да, получил» →
    пустой POST `/api/orders/4242/deliver` (method POST, body length 0,
    no content-type) → `delivered` read-only, кнопок/региона «Получение»
    нет, refetch order/events, в истории событие покупателя;
  - `in_transit` guard: подсказка «Подтверждение появится…», кнопок и
    POST нет;
  - foreign 404: buyer `/orders/4242` и seller `/admin/orders/4242` —
    «Заказ не найден», без данных/действий, только GET detail;
  - DOM history: `<ol>` + 2 `<li>` + `<time datetime>` в порядке
    `paid→shipped` (Продавец) → `shipped→delivered` (Покупатель);
  - manual evidence retry: delivered manual заказ, первый GET
    `/api/orders/4242/manual-evidence` → 500, ошибка + «Повторить»,
    повтор → 200 с receipt preview `https://…`, трек без preview;
    `storageKey`/`sha256`/actor/PII не в DOM, внешних запросов нет.
- `docs/quality/threat-model.md`: только D4 browser-пункт — ссылка на
  новый спек (`:175`, `:267`, `:288`, `:322`, `:354`, `:381`),
  граница UI-stub vs API e2e.
- Evidence: [evidence/](evidence/) — GREEN log/exit, negative control,
  default flags-off, prettier/diff-check/size, verify.
- Коммит/PR: нет (local only, by brief). Ветка
  `task/S5-1a-d4b-browser`, base `1535864`.

## Как повторить

```bash
# 1) Vite dev :5173 с UI-флагом buyer confirm только для теста
VITE_BUYER_CONFIRM_DELIVERED_ENABLED=true \
  pnpm --filter @localhand/web dev -- --port 5173 --strictPort --bypass-lock &
# 2) Playwright Chromium (route stubs, API/DB не нужны)
LIFECYCLE_UI_FLAGS=on \
  pnpm --filter @localhand/web exec playwright test e2e/order-detail-lifecycle-residual.spec.ts
# 3) погасить Vite
```

- Default flags-off Vite + без `LIFECYCLE_UI_FLAGS` → 4 passed, 2 skipped
  (flags-on carrier тесты skip, `test:e2e` не ломается).
- Negative control: flags-off Vite + `LIFECYCLE_UI_FLAGS=on` → 2 expected
  failed (region «Получение» отсутствует), 4 passed.

## Осталось

- Следующий шаг: review не-автора, затем PR/merge train; оркестратор
  независимо прогонит `pnpm verify`.
- Не делать: не включать `VITE_BUYER_CONFIRM_DELIVERED_ENABLED` по
  умолчанию/в прод до решения владельца; не менять `openspec/specs/` и
  `tasks.md` в этой ветке.
- Зависимости/блокеры: нет.

## Грабли

- `VITE_BUYER_CONFIRM_DELIVERED_ENABLED` читается как compile-time env
  Vite (`import.meta.env`): без него `BuyerDeliveryActions` возвращает
  `null`; перезапуск Vite обязателен. Дефолты/`.env.example` не менялись.
- `LIFECYCLE_UI_FLAGS=on` — env-маркер для flags-on тестов (как в
  `lifecycle-flow.spec.ts`/`order-detail-a11y.spec.ts`), не путать с
  Vite env.
- Route patterns для `/api/orders/4242` используют `(\?|$)`, чтобы не
  перехватить `/events`, `/payment`, `/manual-evidence`, `/deliver`.
- `OrderNotFound` рендерит заголовок как `<h2>` (`ScreenState`), не
  `<h1>`; sr-only `<h1>` «Заказ №4242» остаётся в разметке.
- `EvidenceCard` показывает preview только для `https:` URL; в DOM
  проверяется `storageKey`/`sha256`/actor/PII и отсутствие внешних
  запросов.
- `pnpm verify` в свежем worktree требует собранных `shared`/`i18n`
  (шаг `typecheck` делает это сам); тестовая БД для verify —
  `localhand_d4b_test` на `127.0.0.1:55482`.

## Проверки

| Команда | Exit | Результат |
|---|---:|---|
| Playwright flags-on :5173 | 0 | 6 passed (9.5s) |
| Playwright negative control flags-off + LIFECYCLE_UI_FLAGS=on | 1 | 2 failed (expected), 4 passed |
| Playwright default flags-off, env unset | 0 | 4 passed, 2 skipped |
| `DATABASE_URL_TEST=postgres://localhand@127.0.0.1:55482/localhand_d4b_test pnpm verify` | 0 | all checks pass, openspec 12/12 |
| `pnpm exec prettier --check …` | 0 | clean |
| `git diff --check` | 0 | clean |

## Открытые треды

- `#task-S5-1a-d4b`: review/PR (оркестратор).
- `#spec`: не требуется — `No spec change: tests/evidence only`.
- Legal/AV/retention: OPEN, как в D4; флаги по умолчанию off.

## Doc change

- `docs/quality/threat-model.md`: D4 browser-пункт — ссылка на новый спек.
- OpenSpec: `No spec change: tests/evidence only; поведение и флаги по
  умолчанию не меняются.`

## Read-back получателя

«Понял: … Делаю: … Не трогаю: …»
