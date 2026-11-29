# Brief: S4-3e edit — apply W2 copy review (T0)

> **Context:** `status: active` · `updated: 2026-11-29` · `owner: scrum-worker` ·
> `sprint: 4` · `task: S4-3e` · `change: No spec change: copy only` ·
> links: [copy brief](brief.md) · [buyer review](buyer-copy-review.md) ·
> [admin review](admin-copy-review.md) · [voice](../../../../../docs/design/content.md)

## Objective

Применить принятые P1/P2 (и чистые текстовые P3) из двух Copywriter-отчётов
к значениям `packages/i18n/src/resources/ru.ts`; ключи/поведение не менять.
Затем — повторный Copywriter review не-автора и PR.

## Принять

- **Все P1/P2** из `buyer-copy-review.md` и `admin-copy-review.md`.
- **P3 — только pure-text** (значение в `ru.ts` + тесты/локаторы).
- **Пропустить P3.2** (нужен новый kind/label `ScreenState` — это
  компонент, не T0-copy) и все PBI/behavior/owner/legal пункты.
- Если предложенная замена меняет смысл статуса/ошибки — сверить спеку;
  при конфликте пропустить и записать.

## Не делать

- Не менять ключи, namespace, структуру каталога.
- Не менять компоненты/поведение/authz/API; только значения и тесты.
- Не трогать state/board/specs; не мержить.

## AC

- [ ] P1/P2 применены; P3 pure-text применены или обоснованно пропущены.
- [ ] Тесты/e2e обновлены под новые строки; assertions не ослаблены.
- [ ] `pnpm verify` 0; `check:i18n` 0 (baseline 0); e2e 13; axe 72/0.
- [ ] `slop-check` на values-only — 0; `motif-check` — команда/exit
  зафиксированы (REPEAT доменных слов — объяснить, MOTIF 0).
- [ ] Оба отчёта и `brief.md` лежат в task-папке ветки.
- [ ] Size <600 code+tests; если больше — split buyer/admin.
- [ ] report/handoff/evidence; повторный Copywriter review — отдельным
  шагом после PR.

## Evidence

- Список применённых/пропущенных findings с ID.
- `git diff` значений; tests before/after; verify/e2e/axe; baseline 0.
- Slop/motif команды и exit; bundle delta.
