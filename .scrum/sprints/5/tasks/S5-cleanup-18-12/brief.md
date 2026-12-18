# Brief: S5-cleanup-18-12 — синхронизация решений и артефактов 18.12.2026

> **Context:** `status: active` · `updated: 2026-12-18` · `owner: SM` ·
> `sprint: 5` · `task: S5-cleanup-18-12` · `change: No spec change: docs/deploy/planning sync` ·
> `links: [sprint](../../sprint.md) · [HANDOFF 18.12](../../../../../.scrum/HANDOFF-2026-12-18.md) · [legal package](../../../../../docs/legal/package.md)`

## Objective

Перенести в `main` сохранённые в локальном дереве материалы 18.12.2026,
не смешивая их с кодом: решения владельца и документацию (product, legal,
ADR, integrations, runbooks, hosting), deploy-конфигурацию и runbook,
планирование change `12-buyer-seller-accounts`, задачу S5-6 и
исторические review-артефакты; привести ссылки и статусы к факту архива
`08` (PR #175) и `11` (PR #176).

## AC

- [ ] AC-1: все локальные уникальные документы/артефакты 18.12
  перенесены без потери содержания; активные ссылки 08/11 ведут на
  архив/спеку/change в `main`; HANDOFF помечен как исторический снимок;
  S5-6 report/handoff отражают решение владельца 18.12.2026 без fake
  «lawyer approved»; package.md обновлён.
- [ ] AC-2: `openspec validate 12-buyer-seller-accounts --strict` и
  `--all --strict` зелёные (14/14); change 12 — план Sprint 6, код не
  начат; `docs/tasks/backlog.md` дополнен внешними гейтами 08 и P3
  `order.error.title` NBSP.
- [ ] AC-3: `pnpm verify` exit 0 на изолированной PG18; ссылки
  изменённых md bad=0; prettier/diff-check/check:public exit 0; нет
  абсолютных путей/PII/секретов.
- [ ] AC-4: report/handoff/evidence в durable-папке; review не-автора.

## Non-goals

- Не менять код/тесты/миграции/`openspec/specs/`/флаги.
- Не закрывать Sprint 5 и не менять state/board/README/sprint в этом
  PR (closeout — отдельным PR).
