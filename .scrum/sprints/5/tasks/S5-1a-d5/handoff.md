# Handoff — S5-1a-d5

> **Context:** `status: done` · `updated: 2026-12-18` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-1a-d5` · `change: 08-order-lifecycle`
> links: [report](report.md) · [d5-audit](evidence/d5-audit.md) ·
> [checks](evidence/checks.txt) · [link-check](evidence/link-check.txt)

## Read-back (до первой правки)

- **Понял:** закрываю D5 change `08-order-lifecycle` как docs-only T0/T1:
  сверить раздел 08 `docs/quality/threat-model.md` с фактическими
  API/UI/e2e-тестами, зафиксировать решение владельца 18.12.2026 по legal
  backlog (`BUYER_TERMS_POLICY`, C4 `admin.deliver.manual.ackLabel` +
  `SELLER_ACK_POLICY` `2026-12-18-seller-ack`: тексты актуальны и
  owner-approved, формальный legal review — в бэклоге/изолированной
  сессии, не оферта, флаги off, DPA/публикация — отдельный допуск).
- **Делаю:** `evidence/d5-audit.md` (L1–L12 + Проверки → тест file:line /
  статус), точечные правки раздела 08 threat model (UI C1/C4/C5, API
  B5c/D2/D1/D3/A7/A7a/B6, browser D4-срез; убрать устаревшие «(plan)»/D5
  plan; L4 и остаточные риски по legal backlog), ADR 0008 (legal
  backlog/owner decision), при необходимости одна строка в
  `docs/design/copy-decisions.md`; `report.md`, `handoff.md`, `evidence/`;
  проверки `format:check`, `check:public`, `openspec validate --all
  --strict`, `git diff --check`.
- **Не трогаю:** код, тесты, миграции, `openspec/specs/`,
  `openspec/changes/08-order-lifecycle/tasks.md`, state/board/README/
  sprint/events, чужие task-папки, зависимости, чужие разделы threat
  model (payments/delivery/AI). Не коммичу, не пушу, не делаю PR/merge.
  Не заявляю подтверждение юриста без отдельного артефакта.
- **Стоп-условие:** нужна правка кода/тестов/спеки; ссылка ведёт на
  отсутствующий тест или противоречит коду; неясен статус legal/владельца;
  3 неудачи — стоп и сообщение в report/handoff.

## Сделано

- `docs/quality/threat-model.md` (раздел 08): убраны «(plan)»/«owner QA
  D5»/«legal review OPEN»/«seller hash синтетический (все нули)»;
  добавлены UI C1/C4/C5, browser D4-срез, D5-ссылка; L4, security review
  #112 и остаточные риски обновлены под решение владельца 18.12.2026;
  API B5c/D2/D1/D3/A7/A7a/B6 сверены.
- `docs/stack/adr/0008-order-lifecycle.md`: контекст, Manual delivery,
  раздел `Legal backlog (решение владельца 18.12.2026, D5)`, последствия,
  проверки; ссылки на copy-decisions C4 и terms-policy.
- `docs/design/copy-decisions.md`: одна строка в C4 — решение владельца
  18.12.2026 (owner-approved, legal review в backlog/isolated session,
  не оферта, флаги off, DPA/публикация — отдельный допуск).
- `evidence/d5-audit.md`, `evidence/link-check.txt`, `evidence/checks.txt`,
  `report.md`.

## Осталось

- Review не-автора, PR/merge — оркестратор (не коммитил, не пушил).
- D4 browser e2e остаётся `[ ]`: срез в репозитории покрывает manual
  lifecycle и axe 320/1440 light/dark; carrier buyer confirm в браузере,
  404 и preview LCP — открыты.
- Формальный legal review — бэклог/изолированная сессия (D5); DPA и
  публикация — отдельный допуск; числовой срок хранения не установлен.

## Проверки

- `pnpm format:check` — exit 0.
- `pnpm check:public` — exit 0 (1833 tracked files, чисто).
- `pnpm openspec:validate` — exit 0 (12 passed, 0 failed).
- `git diff --check` — exit 0.
- `evidence/link-check.txt` — 543 line-points, bad=0; 12 markdown-ссылок.
- Полный `pnpm verify` — оркестратор (T0 docs; код/тесты не менялись).

## Открытые треды

- Нет. Блокеров нет.
- OpenSpec: `No spec change: документация проверок/решение legal backlog`.
