# Report: S5-1a-c1 — C1 web RED/quality coverage

> **Context:** `status: done` · `updated: 2026-12-18` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-1a-c1` · `change: 08-order-lifecycle` ·
> `tier: T2-путь, test-only verification` · `branch: task/S5-1a-c1-red` ·
> `base: origin/main 5342f6c` · `head: af89b0a` ·
> links: [brief](brief.md) · [handoff](handoff.md) · [audit](evidence/c1-audit.md) ·
> [coverage matrix](evidence/c1-coverage-matrix.md) ·
> [orchestrator verify](evidence/orchestrator-verify.txt) ·
> [spec](../../../../../openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md)

## Итог для координатора (≤ 10 строк)

- Статус: **done** — C1 web-покрытие аудировано, пробелы закрыты тестами,
  negative controls падают по ожидаемой причине и откачены; production
  diff пуст.
- Аудит: [evidence/c1-audit.md](evidence/c1-audit.md) — таблица
  требование → тест file:line → статус; [ручная матрица](evidence/c1-coverage-matrix.md).
- Negative controls: 9 мутаций (`nc-01`…`nc-09`), все exit 1 по
  ожидаемому assertion, production-файлы восстановлены.
- Новые/усиленные тесты: только `*.test.tsx` (3 файла), **721 additions**
  ≤ 1200; production-код не менялся, RED-дефектов C1 не найдено.
- Проверки: targeted **239/239** exit 0 (`c1-targeted-fix.txt`);
  `pnpm verify` на `localhand_c1_test` exit 0 (web 433/433, api 546/546,
  shared 219, i18n 4, openspec strict 12; `orchestrator-verify.txt`);
  prettier/diff-check exit 0.
- Coverage-прогон недоступен без `@vitest/coverage-v8` (зависимости не
  добавлялись) → ручная branch/condition матрица по AC-4.
- Doc change: `No spec change: поведение уже в main; добавлены
  RED/quality controls`.
- Коммит: `af89b0a` (`test(web): close C1 payment error and loading coverage gaps`);
  proof — `evidence/orchestrator-verify.txt`; PR/merge не делал.
- Блокеров нет.

## AC и evidence

| AC | Проверка | Результат | Ссылка |
| --- | --- | --- | --- |
| AC-1 аудит C1 | таблица статусов/actions/истории/409/pay-кнопки/ошибок с file:line | pass | `evidence/c1-audit.md` |
| AC-2 negative controls | 9 временных мутаций web-кода/фикстур, падение по ожидаемой причине, откат, production diff пуст | pass (все exit 1) | `evidence/nc-01-statuses.txt` … `evidence/nc-09-seller-history-429.txt` |
| AC-3 только недостающие тесты | добавлены реальные пробелы: confirm waiting in_transit, cancel/pending, paid без платежа, payment_pending, delivered badge, 409 order_already_paid/payment_requires_review, seller/buyer 409 refetch, seller history состояния, top-level loading/error/401, evidence/ack ошибки, payment loading, payMutation.onError 429/network/generic; существующие усилены (OL/aria-live/time, events refetch, retry) | pass | `evidence/c1-audit.md` §1–2 |
| AC-4 покрытие | coverage-run: exit 1 (`@vitest/coverage-v8` отсутствует); ручная матрица branch/condition → тест | pass (fallback) | `evidence/coverage-attempt.txt`, `evidence/c1-coverage-matrix.md` |
| AC-5 проверки | targeted 239/239 exit 0; `pnpm verify` exit 0 (web 433, API 546, shared 219, i18n 4, strict 12); prettier/diff-check exit 0; size 721 ≤ 1200; абсолютные пути → `<worktree>` | pass | `evidence/c1-targeted-fix.txt`, `evidence/orchestrator-verify.txt`, `evidence/c1-prettier-check.txt`, `evidence/c1-diff-check.txt`, `evidence/c1-size.txt` |
| AC-6 doc change | audit/negative controls + report/handoff; OpenSpec `No spec change` | pass | этот файл, `handoff.md`, `evidence/` |

## Изменения

| Файл | Additions | Deletions | Что |
| --- | ---: | ---: | --- |
| `apps/web/src/pages/OrderPage.test.tsx` | 433 | 4 | усилены history OL/aria-live/time, 409 order+events+retry; добавлены waiting confirm, cancel/pending confirm, 409 payment refetch (2 кода), paid/payment_pending fallback и pay-кнопка, delivered badge, top-level loading/error/401, evidence 429/401, ack 401/404/409, payment loading, payMutation.onError 429/network/generic |
| `apps/web/src/pages/AdminOrdersPage.test.tsx` | 172 | 1 | page-level 409 refetch ship/deliver (order/events/delivery), top-level loading/error/401 seller order |
| `apps/web/src/components/admin/AdminDeliveryCard.test.tsx` | 116 | 0 | seller history `<ol>/<time>/aria-live` усилен; добавлены delivered read-only напрямую, history loading/empty, 429, generic retry, 401 |
| **Итого code+tests** | **721** | **5** | production-код не менялся; evidence/docs вне лимита |

- Production diff: пуст (`evidence/c1-diff-check.txt`).
- Старые evidence-файлы merged-среза C1 UI сохранены; новые файлы
  префиксованы `c1-`/`nc-`.

## Negative controls

Все мутации временные, не коммитились, после каждой выполнен
`git checkout -- <file>`; production diff пуст. В каждом файле
`evidence/nc-*.txt` — diff, команда, ожидаемое падение, assertion/exit,
rollback.

| NC | Мутация | Тест | Exit |
| --- | --- | --- | ---: |
| nc-01-statuses | shipped badge → paid | OrdersPage shipped/delivered labels | 1 |
| nc-02-history-ol | `<ol>` → `<ul>` в buyer history | OrderPage shipped history | 1 |
| nc-03-pay-button | `canPay` разрешает `paid` | OrderPage paid без платежа | 1 |
| nc-04-409-payment | убран `order_already_paid` из refetchable | OrderPage 409 order_already_paid | 1 |
| nc-05-buyer-confirm-guard | `in_transit` разрешён для confirm | OrderPage waiting confirm | 1 |
| nc-06-409-deliver-refetch | 409 не рефетчит confirm | OrderPage 409 confirm | 1 |
| nc-07-409-ship-refetch | ship 409 не инвалидирует order | AdminOrderPage ship 409 | 1 |
| nc-08-409-seller-deliver-refetch | deliver 409 не инвалидирует order | AdminOrderPage deliver 409 | 1 |
| nc-09-seller-history-429 | 429 текст заменён generic | AdminDeliveryCard seller history 429 | 1 |

## Проверки

| Команда | Exit | Результат |
| --- | ---: | --- |
| targeted web vitest (7 файлов, AC-5) | 0 | 239/239 passed (`evidence/c1-targeted-fix.txt`) |
| `DATABASE_URL_TEST=postgres://localhand@127.0.0.1:55482/localhand_c1_test pnpm verify` | 0 | typecheck/lint/format/public/i18n/test/build/openspec; web 433/433, API 546/546, shared 219/219, i18n 4/4, strict 12/12 (`evidence/orchestrator-verify.txt`) |
| `pnpm exec prettier --check` (изменённые тесты и docs) | 0 | clean |
| `git diff --check` | 0 | clean; production diff пуст |
| size (code+tests) | — | 721 additions ≤ 1200 |

Примечание: ранний прогон на общем test DB `127.0.0.1:55482/localhand_test`
(`evidence/c1-verify.txt`, exit 0) совпал с параллельными воркерами и
давал ложные DB-падения из-за взаимных `TRUNCATE`; финальный прогон
на базе `5342f6c` — на изолированной БД `localhand_c1_test`
(`evidence/orchestrator-verify.txt`, exit 0).

## Остаточные ветви (не C1-гейт)

Зафиксированы в `evidence/c1-audit.md` §3: `payment.status.failed` на
OrderPage, pending/generic ошибки ManualDeliveryAck, отдельные
`photo`/`handover_code` в evidence, generic fallback
BuyerDeliveryActions, invalid id/payment loading AdminOrderPage.

## Handoff

- Что осталось: координатору — commit/PR/review не-автора; при желании
  отдельный PBI на coverage-провайдер и остаточные ветви.
- Блокеры: нет.
- Следующий шаг: ревью изменённых `*.test.tsx` и evidence.
