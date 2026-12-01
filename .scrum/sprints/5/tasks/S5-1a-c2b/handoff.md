# Handoff: S5-1a C2b — receipt/photo evidence UI (files flag)

> **Context:** `status: done (local branch, no PR)` · `updated: 2026-12-01` ·
> `owner: scrum-worker` · `sprint: 5` · `task: S5-1a-c2b` ·
> `change: 08-order-lifecycle` · links: [brief](brief.md) ·
> [report](report.md) · [evidence](evidence/)

Durable-путь: `.scrum/sprints/5/tasks/S5-1a-c2b/handoff.md`. Worktree, ветка и
чат — runtime; после merge они исчезают, этот файл остаётся.

## Сделано

- Файлы: `apps/web/src/components/admin/AdminDeliveryCard.tsx`,
  `apps/web/src/lib/api.ts`, `apps/web/src/lib/features.ts`,
  `apps/web/.env.example`, `packages/i18n/src/resources/ru.ts`, тесты
  `AdminDeliveryCard.test.tsx`, `features.test.ts`.
- Коммиты: `fac843b` RED, `f4570d4` GREEN, `6cf1f1c` copy, `3f80158` и
  `98a7c83` test guards. Ветка `task/S5-1a-c2b-files`, base `feb8a93`.
- PR: нет (локальная ветка; push/merge — оркестратор).
- Evidence: [evidence/](evidence/) — RED/GREEN, web, typecheck, check:i18n,
  axe, verify, size, copy pre-check.

## Осталось

- Следующий шаг: Copywriter review не-автора новых draft-строк
  ([запрос](evidence/copy-review-request.md)), затем review/PR
  оркестратором.
- Что не делать: не включать `VITE_MANUAL_EVIDENCE_FILES_ENABLED` /
  `VITE_SELLER_DELIVER_ACTIONS_ENABLED` до legal + D4; не менять
  server/shared/OpenSpec behavior; не расширять срез на buyer UI/AV/S3 live.
- Остаток C2a P3: split `acknowledgment_required` (buyer ack vs stale/чужой
  seller ack) не делался — нужен server PBI с отдельным кодом; текст сейчас
  нейтрален к primary path.
- Permanent browser e2e/axe — D4 debt; ad-hoc axe не заменяет DoD a11y.

## Грабли

- Для receipt/photo deliver кладёт `storageKey` в `evidenceRef`:
  `SellerDeliverBodySchema` strict и отдельного `storageKey` не имеет.
  Сервер проверяет prefix `manual-evidence/{orderId}/`, size/content-type.
- `evidenceSha256` — Web Crypto SHA-256 **байтов файла**; для track —
  SHA-256 строки трека (C2a).
- PUT в signed URL идёт с `credentials: "omit"`: cookie сессии не уходит
  на storage origin. В тестах PUT мокается, реальной сети нет.
- UI-флаг files не заменяет серверные `MANUAL_EVIDENCE_FILES_ENABLED` и
  `MANUAL_DELIVERY_API_ENABLED`; все три гейта включаются вместе.
- Динамический `t()` не проходит `check:i18n`; labels собраны статическими
  вызовами.

## Проверки

| Команда | Exit | Результат |
|---|---:|---|
| `pnpm verify` | 0 | `verified_sha=9431bbe`; см. `evidence/verify.txt` |
| `pnpm --filter @localhand/web test` | 0 | 381/381 |
| targeted vitest | 0 | 108/108 |
| ad-hoc axe on/off | 0 | 16 scans, 0 violations |
| `git diff --check feb8a93..HEAD` | 0 | clean |

## Открытые треды

- `#task-S5-1a-c2b`: Copywriter review новых строк, затем PR.
- `#spec`: не требуется — behavior не менялся, только UI за флагом.
- Review: не-автора, после копирайта; флаги off.

## Doc change

- Host-файл: `No doc change: host docs unchanged; task artifacts in .scrum.`

## Read-back получателя

«Понял: … Делаю: … Не трогаю: …»
