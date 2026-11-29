# Handoff: Task S4-3e — apply W2 copy review edits (T0)

> **Context:** `status: ready-for-review` · `updated: 2026-11-29` ·
> `owner: scrum-worker` · `sprint: 4` · `task: S4-3e` ·
> `change: No spec change: copy only` ·
> links: [brief](brief.md) · [edit brief](edit-brief.md) · [report](report.md) ·
> [evidence](evidence/)

Durable-путь: `.scrum/sprints/4/tasks/S4-3e/handoff.md`. Worktree, ветка и
чат — runtime; после merge они исчезают, этот файл остаётся.

## Сделано

- Файлы: `packages/i18n/src/resources/ru.ts` — 82 значения по P1/P2 и
  чистым P3 из `buyer-copy-review.md` и `admin-copy-review.md`;
  ключи/структура/поведение не менялись.
- 19 test/e2e-файлов: ожидаемые строки/локаторы обновлены 1:1,
  assertions не ослаблены.
- Коммит: **`5a47ee5`** `fix(i18n): apply W2 copy review edits to ru catalog`;
  evidence/report/handoff — отдельным docs-коммитом этой ветки.
- Ветка: `task/S4-3e-copy-edits` от `main@004182b`.
- Evidence: [evidence/](evidence/) — applied/skipped findings, values
  diff, check:i18n, verify, e2e, axe, slop/motif, size, bundle, grep.
- Push: **не выполнен** — среда исполнителя отклонила `git push`
  (`Permission denied: shell`). Ветка и два коммита локальны; координатору
  нужно запушить `task/S4-3e-copy-edits` и открыть PR.

## Осталось

- Следующий шаг: открыть PR и позвать Copywriter на повторный review
  не-автора (отдельный шаг после PR); merge делает не worker.
- Что не делать: не менять значения повторно без review; не трогать
  компоненты/поведение/authz/API/спеки/state/board.
- P3.2 (`ScreenState` empty/not-found) — follow-up Frontend/Designer.
- PBI buyer 1–7 и admin 1–8 — в бэклог S4-5/owner, не T0.

## Грабли

- `motif-check` на каталоге — один «текст»: exit 1 из-за `REPEAT`
  доменных слов (`магазин`, `товар`, `заказ`…), `MOTIF 0`. Не выдавать
  exit 1 за мотив и не считать гейт зелёным; per-screen corpus — S4-5.
- `cart.summary.items` → «Состав» парно с `checkout.summary.items`;
  `common.connectionError` парно с `order.error.description`.
- `admin.product.form.shopSettings` остался «Настроить магазин» —
  поэтому в `AdminProductFormPage.test` два локатора сохранили старый
  текст; не «исправлять» их без изменения ключа.
- `admin.shop.slugRules` перечисляет 3 примера reserved-адресов из 9;
  это точный текст ревью, возможный follow-up Copywriter.
- E2E требует отдельную БД и fake payments/delivery; после правки
  `payments-flow` (badge «Тестовый режим», `/платёж проверит поддержка/`)
  полный прогон 13/13.

## Проверки

| Команда | Exit | Результат |
|---|---:|---|
| `pnpm verify` | 0 | web 284, shared 161, i18n 4, API 225/171 skipped, build, OpenSpec 9/9 |
| `pnpm check:i18n` | 0 | 658 keys, 653 usages, baseline 0 |
| `pnpm test:e2e` | 0 | 13 passed |
| axe | 0 | 72 scans / 0 serious-critical |
| `slop-check` (3 файла) | 0 | OK: slop not found |
| `motif-check` (4 прогона) | 1 | MOTIF 0; только REPEAT доменных слов |

## Открытые треды

- `#task-S4-3e`: вопросов нет.
- `#spec`: No spec change: copy only; конфликтов со спеками нет.
- Review: повторный Copywriter review — после PR.

## Doc change

- `No doc change: copy only` — голос/глоссарий не менялись;
  PBI-8 admin-ревью (оплата/платёж, витрина) — отдельный docs-PR.
