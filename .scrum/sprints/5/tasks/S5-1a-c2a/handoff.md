# Handoff: S5-1a C2a — seller manual deliver: track + seller ack

> **Context:** `status: partial (copy review pending)` · `updated: 2026-12-01` ·
> `owner: scrum-worker` · `sprint: 5` · `task: S5-1a-c2a` ·
> `change: 08-order-lifecycle` · links: [brief](brief.md) ·
> [report](report.md) · [evidence](evidence/)

Durable-путь: `.scrum/sprints/5/tasks/S5-1a-c2a/handoff.md`. Worktree,
ветка и чат — runtime; после merge они исчезают, этот файл остаётся.

## Сделано

- Файлы: `apps/web/src/components/admin/AdminDeliveryCard.tsx`,
  `apps/web/src/lib/api.ts`, `apps/web/src/lib/terms.ts`,
  `packages/i18n/src/resources/ru.ts`, тесты `AdminDeliveryCard.test.tsx`
  и `AdminOrdersPage.test.tsx`.
- Коммиты: `ca88101` RED tests, `7159cac` GREEN implementation,
  `ec61403` copy clarification. Локально, без push/merge/PR.
- PR: нет.
- Evidence: [evidence/](evidence/) — RED/GREEN, web 363/363, typecheck,
  check:i18n, axe 12 scans, verify, size, copy pre-check.

## Осталось

- Следующий шаг: non-author Copywriter review
  (`evidence/copy-review-request.md`); при изменениях — применить
  значения и обновить тесты 1:1, перезапустить targeted + web.
- Что не делать: не включать `VITE_SELLER_DELIVER_ACTIONS_ENABLED` до
  legal + D4; не менять server/shared/OpenSpec behavior; не расширять
  срез на receipt/photo/upload/S3/buyer UI.
- Зависимости/блокеры: legal OPEN; manual server gate
  `MANUAL_DELIVERY_API_ENABLED` — отдельный env, UI-флаг его не
  заменяет.

## Грабли

- Manual `seller_reported` без `trackNumber` не показывает UI-секцию:
  сервер всё равно вернёт 409; валидное состояние всегда с треком.
- `evidenceSha256` — SHA-256 именно строки трека (Web Crypto), не файла.
- 409 `acknowledgment_required` может значить и отсутствие buyer ack, и
  stale/чужой seller ack; копия не утверждает «покупатель не нажимал»,
  а говорит, что нужно подтверждение покупателя.
- Для двух Vite dev-серверов Vite 8 нужен `--bypass-lock`; ad-hoc axe
  снимает API через Playwright routes, без сети/БД.

## Проверки

| Команда | Exit | Результат |
|---|---:|---|
| `pnpm verify` | 0 | web 363, api 254/477, shared 182, i18n 4, openspec 11/11 |
| `pnpm --filter @localhand/web test` | 0 | 363/363 |
| `pnpm check:i18n` | 0 | 0 findings |
| ad-hoc axe on/off | 0 | 12 scans, 0 violations |
| `git diff --check 9661b70..HEAD` | 0 | clean |

## Открытые треды

- `#task-S5-1a-c2a`: Copywriter review новых draft-строк.
- `#spec`: не требуется — server/shared/OpenSpec behavior не менялись.
- Review: не-автора, после копирайта; флаг off.

## Doc change

- Host-файл: `No doc change: host docs unchanged; task artifacts in .scrum.`

## Read-back получателя

«Понял: … Делаю: … Не трогаю: …»
