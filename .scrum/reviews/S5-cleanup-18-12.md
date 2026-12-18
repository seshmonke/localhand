# Ревью S5-cleanup-18-12: синхронизация решений и артефактов 18.12.2026

Task: `S5-cleanup-18-12` · Tier T0 · `No spec change: docs/deploy/planning sync`.
Base: `df00693` (PR #176) · Head: `e5b714a` · Ветка: `task/S5-cleanup-18-12` ·
PR: #177. Ревьюер — `scrum-reviewer`, не автор.

Read-back: сверить перенос материалов 18.12, ссылки 08/11, owner-approved
формулировки без «lawyer approved», deploy-конфиги на секреты/PII, план
change 12, `pnpm verify`/ссылки/prettier/check:public, отсутствие изменений
кода/тестов/спек/state/board/README/sprint. Код не правлю, не мержу.

## Вердикт: APPROVE

T0-гейты закрыты: `openspec validate 12 --strict` valid и
`--all --strict` 14/14, `pnpm verify` exit 0 по evidence (web 433, API 549,
shared 219, i18n 4), `check:public` 2066 tracked exit 0, prettier и
`git diff --check` чисто, локальные ссылки изменённых md bad=0 (589 ссылок).
Блокирующих P0/P1 нет. Находки P2/P3 ниже не блокируют merge; P2 закрыть в
closeout PR до закрытия Sprint 5.

## Находки

| Sev | Файл:строка | Доказательство | Действие |
|---|---|---|---|
| P2 | `.scrum/HANDOFF-2026-12-18.md:8` (ср. `:3-6`, `:23-36`, `:85-101`, `:106`) | Шапка помечает файл «Исторический снимок», но строка 8 называет его «durable-точка для следующей сессии»; в теле без пометки остаются утренние факты: `08` 28/45, `11` «черновик в ветке 46f2336, не в main», strict 13/13, а «Как продолжить» велит брать остатки `08`. Факт: `08` архивирован (45/45), `11` в main (PR #176), strict 14/14. | Убрать/переформулировать «durable-точка» и явно пометить разделы «Сейчас»/«Как продолжить» как исторические (или сократить до исторической сводки со ссылкой на актуальные источники). Owner: SM, до closeout. |
| P3 | `.scrum/sprints/5/tasks/S5-6/handoff.md:11` | «новый снимок публичной структуры ещё не в main» — после PR #177 `docs/legal/package.md` и структура юрпакета в main. | Обновить фразу или пометить handoff историческим снимком с датой. |
| P3 | `openspec/changes/12-buyer-seller-accounts/design.md:156-157`, `proposal.md:160` | Ссылаются на раздел `seller.localhand.store` в `docs/quality/threat-model.md` как на существующий; в файле такого раздела нет (grep пуст), его добавляет задача `0.1` в `tasks.md:10-12`. | Явно написать «будет добавлен в 0.1» либо добавить раздел при старте change 12 (сейчас `Status: plan`, риска для текущего кода нет). |
| P3 | `.scrum/sprints/5/tasks/S5-cleanup-18-12/evidence/verify.txt:1,42` vs `evidence/checks.txt:4` | `verify.txt` снят на `head=df00693+working` и показывает 2061 tracked, `checks.txt` — 2066 tracked на `e5b714a`; в коммите только docs/deploy/planning, код и тесты не менялись. | В отчёте/evidence указать, что verify снят до коммита на том же рабочем дереве (или перезапустить на `e5b714a`); `check:public` на полном HEAD отдельно exit 0. |
| P3 | `.scrum/README.md:20,24` | Активная карта всё ещё пишет «`11` spec/design PR — после архива 08» и «live-ключи/деплой — owner…», хотя 11 в main, а деплой выполнен 18.12. Не менялась по non-goal брифа. | Обновить README в closeout PR вместе с state/board/sprint (как заявлено в handoff задачи). |

## Проверено

- **Целостность переноса.** На месте: `docs/legal/{package,context,README}.md`,
  `deploy/*`, `docker-compose.prod.yml`, `.dockerignore`, `scripts/deploy.sh`,
  `docs/stack/runbooks/deploy.md`, change 12 (proposal/design/tasks/specs,
  `Status: plan`, 0/27, 0/27 `[ ]`), S5-6 task/evidence, reviews 113/114 и
  исторические reviews, HANDOFF добавлен с пометкой исторического снимка.
- **Ссылки 08/11.** В изменённых активных доках нет локальных ссылок на
  `openspec/changes/08-order-lifecycle`; используются archive
  `2026-12-18-08-order-lifecycle` и `openspec/specs/order-lifecycle/spec.md`;
  `11` ведёт на change в main. Старые пути остались только в исторических
  reviews (115 — цитата, 128 — ссылки на GitHub по старым SHA), это не
  активные пути.
- **Owner-approved.** `docs/legal/package.md:27-30`, S5-6 report:74-78,
  handoff:27-28, `docs/tasks/05-mvp-foundation.md:147-153` фиксируют
  owner-approved 18.12.2026 и «подтверждение юриста не заявляется»/formal
  legal review в backlog; fake «lawyer approved» не найден (grep чист).
- **Безопасность/PII.** `deploy/prod.env.example` — только placeholders
  (`replace-with-*`, `disabled` по умолчанию); реальных секретов/паролей в
  `deploy/*`, `scripts/deploy.sh`, `docker-compose.prod.yml` нет; `deploy.sh`
  — mode 100755, `set -euo pipefail`, пароль/ключи не печатает. Абсолютных
  локальных путей/PII в новых артефактах нет (grep + `check:public` 2066
  tracked exit 0); публичный IP сервера — инфраструктурный факт из hosting.md.
- **Границы PR.** Изменены только docs, deploy-конфиги, `.scrum`-артефакты и
  `openspec/changes/12-*` (+ 1 строка ссылки в `10-ai-agent/tasks.md`).
  Код/тесты/миграции/`openspec/specs/`/state/board/README/sprint не
  затронуты. Флаги и внешние гейты не выданы за Done: 08 external gates и
  P3 `order.error.title` NBSP добавлены в `docs/tasks/backlog.md:588-602`.
- **Verify.** Evidence `verify.txt`: `openspec validate 12 --strict` exit 0,
  `--all --strict` 14/14, verify exit 0 (web 433/API 549/shared 219/i18n 4),
  prettier/check:public/check:i18n/diff-check зелёные. Независимо повторены:
  `openspec validate --all --strict` 14/14 exit 0, `check-public-repo.mjs`
  2066 tracked exit 0, `prettier --check` изменённых, `git diff --check`
  origin/main..HEAD exit 0, проверка локальных ссылок 107 изменённых md — 589
  ссылок, bad=0.
- **Drift.** Будущее не выдано за текущее: change 12 — plan, seller-поддомен
  и 60-минутный резерв помечены как не реализованные/не настроенные, deploy
  выполнен 18.12 явно как ручной; `No spec change` указан с причиной в
  brief/report/handoff/PR body; `Text: No text change: ...` в PR body есть.
  Остаточные drift-пункты — P2/P3 выше.

## Trace

Task `S5-cleanup-18-12` → `No spec change: docs/deploy/planning sync` (T0) →
PR #177 → этот review-артефакт → `evidence/{verify,checks}.txt` →
`report.md` `status: done`. Обновление state/board/README/sprint отложено в
closeout PR по non-goal брифа.
