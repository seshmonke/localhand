# Handoff: S4-5 — Sprint 4 close (техническая часть)

> **Context:** `status: ready-for-review` · `updated: 2026-11-29` ·
> `owner: scrum-worker` · `sprint: 4` · `task: S4-5` ·
> `change: No spec change: i18n refactor` ·
> links: [brief](brief.md) · [report](report.md) · [evidence](evidence/) ·
> [i18n 100%](../../i18n-100.md)

## Состояние

- Ветка: `task/S4-5-close`, база `136942e` (`docs(s4-5): add close brief`).
- Коммит: **`af70f60`** `chore(sprint-4): close i18n 100%, axe surfaces and
  preview LCP`.
- Upstream/PR: **не создан**. `git push` и `gh pr` в этом окружении
  отклонены (`permission.rejected`), нужен push оркестратора/CI-аккаунта.
- Код и evidence готовы; review/retro Sprint 4 — зона SM и не писались.

## Что сделано

- Axe: в `apps/web/e2e/a11y.spec.ts` добавлены Product, 404, Login
  (анонимный контекст; `/login` редиректит залогиненных) и helper `scan`;
  в `layout.spec.ts` — `/admin/products`. Итог: **88 сканов, 0
  serious/critical, 0 нарушений**; старые 72 сохранены.
- Product page: eyebrow `text-accent-red` → `text-accent-red-text`;
  axe RED на 320 light (`color-contrast`, serious), после правки GREEN.
  Текст и поведение не менялись.
- Preview LCP: собранный бандл + `vite preview` :4173, бюджет enforced:
  `/` **544 ms**, `/checkout` **720 ms**, `/orders/:id` **888 ms** (< 2500).
- Split-brain: `shipment.service.ts` пишет `delivery.missingValue`;
  `common.notSpecified` удалён; 658 → 657 уникальных ключей; сохранённое
  значение `"Не указан"` подтверждено API DB-тестом.
- ADR 0006: добавлен stored translation risk (`order_deliveries`
  placeholder хранит ru-значение; вторая локаль потребует миграции/
  вычисления).
- Allowlist: причина `common.greeting` исправлена на test-only
  (production usage 0).
- `.scrum/sprints/4/i18n-100.md`: baseline 0, 657 ключей, 35
  allowlisted-вхождений, audit meta/seed/provider/tests, strict probe
  0→1→0.

## Проверки (exit 0)

- `pnpm verify`: typecheck, lint, format, check:public, check:i18n, test,
  build, OpenSpec 9/9; API 396/396, web 284/284, shared 161/161,
  i18n 4/4.
- `pnpm check:i18n`: baseline 0, 657 keys, 35 allowlisted.
- `pnpm --filter @localhand/web test:e2e`: 13 passed (dev).
- Preview `e2e/perf.spec.ts`: 1 passed, budget enforced.
- `git diff --check`: чисто.
- Размер: 102 строки code+tests (≤ 600), split не нужен.

## Дальше

1. Push ветки и открыть PR (сейчас блокирует environment permission).
2. Review не-автора: axe evidence, ADR risk, i18n 100%.
3. Merge по одному; после merge — повторный `verify`.
4. SM: review/retro Sprint 4 (демо, вердикты, метрики 752→0).
5. Owner-гейт: field p75/RUM остаётся backlog P3; preview lab LCP
   пройден, DoD-прокси v1 закрыт.

## Блокеры

- Push/PR: `permission.rejected` в этом окружении. Код и evidence
  локально в коммите `af70f60`.
