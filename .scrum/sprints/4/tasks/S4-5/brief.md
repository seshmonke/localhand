# Brief: S4-5 — Sprint 4 close

> **Context:** `status: pending` · `updated: 2026-11-29` · `owner: SM` ·
> `sprint: 4` · `task: S4-5` · `change: No spec change: i18n refactor` ·
> links: [sprint](../sprint.md) · [review](../review.md) ·
> [retro](../retro.md) · [DoD](../../../../../docs/quality/dod.md)

## Objective

Закрыть Sprint 4 с evidence: 100% i18n gate, a11y на изменённых
поверхностях, preview LCP, bundle, verify/OpenSpec, review/retro.
Продуктовое поведение не меняется.

## AC

- [ ] Axe targets покрывают изменённые поверхности: Product, 404,
  Login, `/admin/products` (+ существующие); 0 serious/critical на
  320/1440 light/dark; raw JSON в evidence.
- [ ] Preview LCP <2500 ms для `/`, `/checkout`, `/orders/:id`
  (preview-сборка; если окружение недоступно — owner-гейт с причиной).
- [ ] Bundle delta в бюджете ADR 0004; цифры в evidence.
- [ ] `pnpm verify` 0; OpenSpec 9/9; baseline 0; strict probe 0→1;
  allowlist только meta/tests/seed/provider; причина `common.greeting`
  исправлена.
- [ ] Split-brain `common.notSpecified` / `delivery.missingValue`:
  reuse одной клавиши или тест инварианта.
- [ ] Stored translation risk (`order_deliveries` placeholder) — строка
  в ADR 0006 или комментарий.
- [ ] 100% отчёт: 0 findings, 658+ keys, allowlist 35, покрытие.
- [ ] Review/retro заполнены: демо, вердикты, метрики (752→0), 1–2
  действия с owner.

## owns

- `apps/web/e2e/a11y.spec.ts` и/или targets (только тесты).
- `docs/stack/adr/0006-i18n.md` (риск/последствия).
- `scripts/i18n-allowlist.json` (только reason).
- `.scrum/sprints/4/review.md`, `retro.md`, evidence S4-5.
- Тест/один ключ для `common.notSpecified`/`delivery.missingValue`.

Не трогать: продуктовые тексты/поведение, specs, API, схемы.

## Gates

- e2e 13 + новые axe targets; axe 0 serious/critical 320/1440.
- `pnpm verify`; `pnpm check:i18n`; `pnpm test:e2e`; preview LCP.
- 100%: baseline пуст, allowlist объяснён.

## Evidence

- Команды+exit: verify, check:i18n, e2e, axe (raw JSON), LCP.
- Bundle raw/gzip; allowlist diff; ADR diff; review/retro.
