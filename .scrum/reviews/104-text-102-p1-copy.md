# Review: PR #104 — TEXT-102-P1, seller CTA

> **Context:** `status: approved` · `updated: 2026-11-29` ·
> `owner: Copywriter (не автор)` · `tier: T1 (text layer T0)` ·
> `task: TEXT-102-P1` · `change: No spec change: copy + CTA state` ·
> `base: 03514b2` · `head: df158f5` · `previous head: 56b0239` ·
> `branch: task/TEXT-102-p1` · `PR: #104` ·
> links: [copywriting](../../docs/design/copywriting.md) · [content](../../docs/design/content.md) ·
> [copy-decisions](../../docs/design/copy-decisions.md) · [audit 102](102-full-copy-audit.md) ·
> [PR #104](https://github.com/seshmonke/localhand/pull/104)

## Итог

- **Re-review `df158f5`: APPROVE.** P1 — 0, P2 — 0, P3 — 0.
- Первичное ревью `56b0239`: CHANGES, P2 — 1, P3 — 1. P2 закрыт
  решением owner: `marketplace.sellers.point3` остаётся, оформлен как
  PBI-8/open, owner/legal, риск legal/trust принят; 0% не утверждается.
  P3 evidence whitespace закрыт.
- CTA-строка и поведение не менялись: «Стать продавцом» — глагол + роль,
  без «Скоро», ссылка на `/login`, после входа без `next` — `/admin`
  (`safeNext(null)`), где начинается создание магазина. С шапкой
  «Открыть магазин» не конфликтует: та же воронка, другая ступень.
- `point3` «Без комиссии с продаж.» остаётся как residual PBI-8; это не
  P1/P2/P3 после решения owner, но открытый legal/trust вопрос.
- PR body: `Text:` и doc-change есть; CTA в `copy-decisions.md` —
  `applied` (PR #104, T1).

## CTA и контекст

| Место | Текст | Вердикт |
|---|---|---|
| `marketplace.sellers.cta` | «Стать продавцом» | **PASS.** Глагол + роль, 2 слова; ссылка `/login`; после входа `/admin`; старого «Скоро» нет |
| `app.openShop` (шапка) | «Открыть магазин» | **PASS.** Та же ссылка `/login`; «Открыть магазин» — результат, «Стать продавцом» — роль; противоречия нет |
| `descriptionFirst` | «Подключите ЮKassa, загрузите товары и получите ссылку на магазин.» | **PASS.** Процесс, без обещания трафика |
| `descriptionSecond` | «Покупатели увидят магазин в общей витрине, а заказы — в кабинете.» | **PASS.** Механизм, не результат «приведём покупателей» |
| `point1` / `point2` | «Свой магазин.» / «Общая витрина.» | **PASS.** Короткие факты, один образ |
| `point3` | «Без комиссии с продаж.» | **PBI-8/open** — решение owner, не P2 после re-review |

После входа: `safeNext(null) === "/admin"`; `AdminShopPage` создаёт
магазин; `LoginPage.test.tsx` — 13/13. Для новичка `/admin` — старт
онбординга, для существующего продавца — кабинет. «Стать продавцом» не
обещает мгновенный статус: следующий экран объясняет шаги.

## P2 — закрыт решением owner

| ID | Key | Статус | Решение |
|---|---|---|---|
| P2-1 | `marketplace.sellers.point3` | **CLOSED** | В `docs/design/copy-decisions.md` записано: строка остаётся, PBI-8/open, owner/legal, риск legal/trust принят владельцем; 0% не утверждается. CTA — `applied` (PR #104, T1). Это residual PBI, не блокер. |

Первичная находка была P2, потому что живой CTA стоял рядом с
неподтверждённым коммерческим обещанием. Owner выбрал не утверждать 0% и
не удалять строку, а держать её открытой как PBI-8. Решение
зафиксировано до merge, поэтому повторно блокировать нечем; если
owner/legal позже признает обещание ложным — это P1 и удаление строки,
но это уже PBI-8.

## P3 — закрыт

| ID | Место | Статус | Решение |
|---|---|---|---|
| P3-1 | `.scrum/tasks/TEXT-102-P1/evidence/` | **CLOSED** | Trailing whitespace и blank line EOF убраны; `git diff --check 03514b2` — exit 0. |

## Проверки

| Команда | Exit | Результат |
|---|---:|---|
| `pnpm verify` | 0 | web 285/285, i18n 4/4, shared 161/161, API 225 (+171 skipped), build, OpenSpec 9/9 |
| `node scripts/check-i18n.mjs` | 0 | 657 keys, 652 usages, baseline 0 |
| `vitest MarketplacePage.test.tsx` | 0 | 12/12 |
| `vitest LoginPage.test.tsx` | 0 | 13/13, включая `safeNext(null) === "/admin"` |
| `slop-check packages/i18n/src/resources/ru.ts` | 0 | `OK: slop not found` |
| `git diff --check 03514b2` | 0 | whitespace clean, evidence в порядке |
| e2e / axe | — | по evidence: 13/13, 88/0; независимо не перезапускал |

## Re-review `df158f5` — финальный вердикт

**APPROVE.** P1 — 0, P2 — 0, P3 — 0.

P2-1 закрыт не подтверждением «0%», а решением owner: `point3` остаётся
как PBI-8/open, owner/legal, риск legal/trust принят. Запись есть в
`docs/design/copy-decisions.md`; CTA — `applied` (PR #104, T1); PR body
содержит `Text:` и doc-change. Это residual PBI, не блокер.

CTA-строка «Стать продавцом» и переход `/login` → `/admin` не менялись;
слопа, двусмысленности и ложного «Скоро» нет; с шапкой «Открыть магазин»
согласовано. P3 evidence закрыт, `git diff --check 03514b2` — 0. Новых
copy-проблем нет. Merge — не автору; после merge — повторный `pnpm
verify` по AGENTS.
