# Report: TEXT-102-P1 — seller CTA enabled

> **Context:** `status: done` · `updated: 2026-11-29` · `owner: scrum-worker` ·
> `sprint: — (post-sprint T1)` · `task: TEXT-102-P1` ·
> `change: No spec change: copy + CTA state` · `tier: T1` ·
> `base: 03514b2` · `code: 257e092` · `docs: 56b0239` ·
> `head: review-fix commit (PR #104)` ·
> links: [brief](brief.md) · [handoff](handoff.md) ·
> [PR #104](https://github.com/seshmonke/localhand/pull/104) ·
> [audit 102](../../reviews/102-full-copy-audit.md) ·
> [decisions](../../../docs/design/copy-decisions.md) ·
> [content](../../../docs/design/content.md) · [evidence](evidence/)

## Итог для координатора

- CTA продавца на витрине включён: `<Link to="/login">` вместо
  `<Button disabled>`, текст «Стать продавцом». После входа без `next`
  открывается `/admin` (`safeNext(null)`, тест `LoginPage.test.tsx`).
- TDD: RED до кода (`1 failed | 11 passed`), GREEN после
  (`12 passed`). Тест проверяет role link, `href="/login"` и отсутствие
  строки «Скоро: стать продавцом»; no-op `not.toBeDisabled()` убран по
  ревью PR #104.
- Включение CTA вскрыло реальный axe serious `color-contrast`:
  `accent` = `bg-accent-red #ff3b30` + `text-paper` = 3.55:1, не AA
  для 18 px/600. Раньше дефект был скрыт `disabled` (axe исключает
  disabled-контролы). Исправлено локально: `cn(buttonVariants(...),
  "text-inverse")` → `#0a0a0a` на `#ff3b30` в обеих темах = 5.58:1.
  Общий `accent`-вариант в `packages/ui` не менялся.
- Ревью PR #104 закрыто: `copy-decisions` — CTA `applied` (PR #104,
  T1), `point3` — PBI-8/open без подтверждённых условий комиссии; PR
  body — `Text:` и doc-change; whitespace evidence, ссылки brief,
  no-op assert и LCP-note исправлены.
- `pnpm verify` **0**; `check:i18n` **0** (657 keys, baseline 0);
  web **285/285**; e2e **13/13**; axe **88/0**; bundle **+0.01 kB raw
  / +0.01 kB gzip** (округление). Size **28** строк (24+/4−) ≤ 600.
- PR #104: CI `verify` pass на `56b0239`; review-fix head — новый
  прогон. Мержа не было. Блокеров нет.

## Ответ на ревью PR #104

| ID | Статус | Что сделано |
|---|---|---|
| P2 scrum-1 | closed | `docs/design/copy-decisions.md`: CTA `applied` (PR #104, T1), «сейчас disabled» убрано в историю; добавлена запись 29.11.2026 о `point3` — PBI/open, строка остаётся, owner/legal, риск принят; заведён PBI-8 |
| P2 scrum-2 | closed | report/handoff: PR #104, code `257e092`, docs `56b0239`, CI verify pass; убрано «push недоступен/ветка локальная» |
| P2 copywriter | closed | `marketplace.sellers.point3` не менялся; решение зафиксировано в `copy-decisions`; в PR body — `Text: .scrum/reviews/102-full-copy-audit.md`, `No doc change` заменён на doc-change |
| P3-4 | closed | evidence: убраны trailing whitespace и лишние blank line EOF; `git diff --check 03514b2` = 0 |
| P3-5 | closed | `brief.md`: `../../reviews/…`, `../../../docs/…` |
| P3-6 | closed | `MarketplacePage.test.tsx`: no-op `not.toBeDisabled()` убран; role link + `href` достаточно |
| P3-7 | closed | [preview-lcp-note](evidence/preview-lcp-note.md): T1 не меняет LCP-поверхность; preview 544/720/888 мс; dev info-only 3500/3656/3860 мс; waiver не нужен |

## Изменения

| Файл | Что |
|---|---|
| `packages/i18n/src/resources/ru.ts` | `marketplace.sellers.cta`: «Скоро: стать продавцом» → «Стать продавцом»; ключи/порядок не менялись (657 → 657); `point3` не менялся |
| `apps/web/src/pages/MarketplacePage.tsx` | seller CTA — `<Link to="/login">` с `buttonVariants({ variant: "accent", size: "lg" })` + `w-full sm:w-auto`; `cn` + `text-inverse` для AA-контраста |
| `apps/web/src/pages/MarketplacePage.test.tsx` | новый тест: link «Стать продавцом», `href="/login"`, «Скоро: стать продавцом» не рендерится |
| `docs/design/copy-decisions.md` | CTA `applied`; `point3` — PBI-8/open, owner/legal, риск принят |
| `.scrum/tasks/TEXT-102-P1/*` | report, handoff, evidence, ссылки brief, LCP-note |

Старого теста на disabled/«Скоро» в репозитории не было (grep по
`Скоро` находил только `ru.ts` и docs) — переписывать было нечего;
новый тест закрывает AC.

## TDD evidence

- RED: [red-test.txt](evidence/red-test.txt) — `Test Files 1 failed
  (1)`, `Tests 1 failed | 11 passed (12)`, `findByRole("link", {
  name: "Стать продавцом" })` не найден.
- GREEN targeted: [green-targeted.txt](evidence/green-targeted.txt) —
  `12 passed (12)`.
- Default next: [login-next-targeted.txt](evidence/login-next-targeted.txt)
  — `LoginPage.test.tsx` **13/13**, в т.ч. `safeNext(null) === "/admin"`.

## Проверки

| Команда | Exit | Результат | Evidence |
|---|---:|---|---|
| `pnpm verify` | 0 | typecheck, lint, format, public, i18n, tests, build, OpenSpec 9/9 | [verify](evidence/verify.txt) |
| `node scripts/check-i18n.mjs` | 0 | 657 keys / 652 usages, baseline 0 | [check-i18n](evidence/check-i18n.txt) |
| `pnpm --filter @localhand/web test` | 0 | 285/285 (37 files) | [verify](evidence/verify.txt), [web-tests](evidence/web-tests.txt) |
| `pnpm test:e2e` | 0 | 13 passed (3.9m) | [e2e](evidence/e2e.txt) |
| axe (4 e2e JSON) | 0 | 88 scans / 0 serious-critical | [axe-summary](evidence/axe-summary.txt) |
| targeted `MarketplacePage.test.tsx` | 0 | 12/12 | [green](evidence/green-targeted.txt) |
| `git diff --check 03514b2` | 0 | whitespace чист | [diff-check](evidence/diff-check.txt) |
| size | — | code+tests 24+/4− = 28 строк, 3 файла | [size](evidence/size.txt), [files](evidence/files-changed.txt) |
| bundle | — | baseline 709.56 kB / 195.58 kB gzip → branch 709.57 / 195.59, **+0.01 kB** | [bundle](evidence/bundle-delta.txt) |
| preview LCP | — | S4: 544/720/888 мс; dev e2e info-only; waiver не нужен | [lcp-note](evidence/preview-lcp-note.md) |

Первый e2e-прогон упал ровно на новом контрасте
([e2e-attempt1-axe-fail.txt](evidence/e2e-attempt1-axe-fail.txt),
`catalog-320-light`, target `.sm\:w-auto`); после правки — зелёный
[axe-focused](evidence/axe-focused.txt) и полный [e2e](evidence/e2e.txt).
Проверки не ослаблялись: axe-порог и набор страниц те же.

## Не тронуто

`marketplace.sellers.point3` (значение в `ru.ts`), PBI-1…7, og-теги,
T0-тексты кроме `marketplace.sellers.cta`, `ScreenState`,
digital-скоуп, state/board/`openspec/specs/`, шапка `app.openShop`,
`/login` и `safeNext`. Код — только 3 файла:
[not-touched](evidence/not-touched.txt), [keys](evidence/keys-unchanged.txt).
`docs/design/copy-decisions.md` изменён по ревью PR #104 (запись
решения и статус), не как T0-текст.

## Замечания для ревью

1. `cva` 0.7.1 не мержит `className` (только clsx), поэтому цвет
   переопределён через `cn`/tailwind-merge; `text-ink` не подошёл —
   в dark-теме `--color-ink` становится белым и снова даёт 3.55:1.
   `--color-inverse` остаётся `#0a0a0a` в обеих темах.
2. Если `accent`-вариант понадобится где-то ещё, контраст стоит
   исправить в `packages/ui` отдельным решением Designer; в этой
   задаче shared-вариант не менялся, чтобы не расширять скоуп.
3. E2E/axe — локальный прогон, не CI: стенд DB :5433 + API :3000
   (`SMS_PROVIDER=dev`, fake payments/delivery) + web dev :5173.
