# Report: Task S4-3d1 — admin product form copy to i18n catalog

> **Context:** `status: ready-for-review` · `updated: 2026-11-29` ·
> `owner: scrum-worker` · `sprint: 4` · `task: S4-3d1` ·
> `change: No spec change: i18n refactor` ·
> links: [brief](brief.md) · [handoff](handoff.md) · [evidence](evidence/) ·
> [ADR 0006](../../../../../docs/stack/adr/0006-i18n.md) ·
> [text review W2](../../../../reviews/text-site-audit.md)

## Итог для координатора (≤ 10 строк)

- Статус: **ready-for-review**. W2 admin product form → typed `ru.ts`;
  значения, коды ошибок, валидация и payload не менялись.
- Ветка `task/S4-3d1-product-form-catalog` от `main@1086a49` (brief);
  code-коммит **`6dcc221`**.
- 90 findings → 0 в четырёх файлах; keys **+85** (`admin.product.form.*`
  51, `field.*` 14, `error.*` 20) и reuse
  `common.*`: `common.connectionError`, `common.retry`,
  `common.sessionExpired.inline`.
- Baseline: **125 → 35** (−90, 0 added), deadKeys **0**.
- Code+tests: **535** строк (+360 изменённых, +175 новые тесты, baseline
  excluded) — ≤ 600, split не нужен.
- `pnpm verify` **0**; `check:i18n` **0**; web **268 → 277** (35 files);
  characterization 9/9 до и после; e2e **13 passed**; axe **72 scans / 0**.
- Bundle: **+6 299 B raw (+0.898%) / +222 B gzip (+0.114%)** — бюджет
  ADR 0004 пройден.
- Блокеров нет. Doc change: `No doc change: i18n refactor`.
- Evidence: [evidence/](evidence/).

## AC и evidence

| AC | Проверка | Результат | Ссылка |
|---|---|---|---|
| Все строки в `ru.ts`; в файлах нет кириллицы | `pnpm check:i18n` | pass: 0 actionable findings в `AdminProductFormPage`, `ProductFormFields`, `product-form`, `product-errors` | [check](evidence/check-i18n.txt), [baseline](evidence/baseline-prune.txt) |
| Ключи `admin.product.form.*`, `admin.product.field.*`, `admin.product.error.*`; typed/t; reuse `common.*` | `typecheck`, `check:i18n` (625 keys, 620 usages, dynamic 0, dead 0) | pass: +85 ключей; reuse `common.connectionError`, `common.retry`, `common.sessionExpired.inline` | [check](evidence/check-i18n.txt) |
| Значения/коды ошибок идентичны; валидация и payload не меняются | values identity + characterization before/after | pass: 90/90 baseline-значений совпали (78 exact, 5 interpolation, 7 fragments/union); 9/9 characterization на HEAD и после; существующие тесты 268/268 | [values](evidence/values-identity.txt), [before](evidence/tdd-characterization-before.txt), [after](evidence/tdd-characterization-after.txt) |
| `pnpm verify` 0; `check:i18n` 0; baseline −90/0 added, deadKeys 0 | команды | pass: 125 → 35; 0 added; deadKeys 0 | [verify](evidence/verify.txt), [diff](evidence/baseline-diff.txt) |
| Tests/e2e 13; axe 72/0 | web/e2e/a11y | pass: web 277, e2e 13 passed, axe 72/0 | [e2e](evidence/e2e.txt), [axe](evidence/axe-summary.txt) |
| Product list/status/table (d2), shop/cart/auth/shared не тронуты | `git show --stat 6dcc221` | pass: только 4 целевых production-файла, 3 characterization-теста, `ru.ts`, baseline | [files](evidence/files-changed.txt), [size](evidence/size.txt) |

## TDD / characterization

- T1 refactor без изменения поведения. RED-этап для refactor не
  применим: поведение зафиксировано characterization-тестами.
- Characterization-тесты написаны до миграции и прогнаны на HEAD:
  `product-form.test.ts` (name/price/dimension/max-ошибки),
  `product-errors.test.ts` (code/status/network mapping),
  `ProductFormFields.test.tsx` (labels/hints/dimensions/field error) —
  **9/9 на HEAD** ([before](evidence/tdd-characterization-before.txt)).
- На HEAD одновременно прогнаны существующие 32 файла: **268/268**.
- После миграции те же 9/9 и полный набор **277/277**; тесты и локаторы
  не переписывались под ключи — значения совпадают.
- Механическая сверка значений: каждый из 90 удалённых baseline-текстов
  найден в каталоге как exact/interpolation/fragment — **90/90**
  ([values](evidence/values-identity.txt)).
- Characterization поймала расхождение в одном черновике ключа
  (`saveNetwork`: «ещё раз» вместо «снова»); значение исправлено до
  коммита — это и есть evidence, что тест ловит дрейф.

## Изменения

- `packages/i18n/src/resources/ru.ts` — **+85 ключей**:
  `admin.product.form.*` 51, `admin.product.field.*` 14,
  `admin.product.error.*` 20; значения — ровно текущие W2-строки.
- `apps/web/src/pages/AdminProductFormPage.tsx` — 52 findings →
  `useTranslation`/`t("admin.product.form.*")`; loading/empty/error,
  форма create/edit, статус-карточка, announcements; reuse
  `common.connectionError`/`common.retry`.
- `apps/web/src/components/admin/ProductFormFields.tsx` — 14 findings →
  `admin.product.field.*`; hints с `{{max}}`, dimension labels.
- `apps/web/src/components/admin/product-form.ts` — 15 findings →
  `admin.product.error.*` (включая 4 per-dimension range-ключа);
  `t("…", { max })`; сигнатуры `parsePriceInput`/`validateProductForm`/
  `diffProduct` не менялись.
- `apps/web/src/components/admin/product-errors.ts` — 9 findings →
  `admin.product.error.*` + reuse `common.sessionExpired.inline`; коды и
  status-ветки те же.
- Новые characterization-тесты: `ProductFormFields.test.tsx`,
  `product-form.test.ts`, `product-errors.test.ts` (+175 строк).
- `scripts/i18n-baseline.json` — prune 125 → 35 (−90, 0 added).
- Контракты/схема/миграции/зависимости: не менялись. Payload create/PATCH
  и правила валидации — без изменений; только источник текста.

## Проверки

| Команда | Exit | Вывод (хвост) |
|---|---:|---|
| `pnpm verify` | 0 | web 277, i18n 4, shared 161, API 224/170 skipped, build, OpenSpec 9/9 |
| `pnpm check:i18n` | 0 | 35 findings, 625 keys, 620 usages, deadKeys 0 |
| `pnpm test:e2e` | 0 | 13 passed; axe 72 scans / 0 |
| bundle | — | +6 299 B raw / +222 B gzip (+0.114%), ADR 0004 pass |

E2E-стенд: отдельная БД `localhand_s4d1` (PostgreSQL 18 в Docker,
порт 5433), API :3000 с `SMS_PROVIDER=dev`, fake payments/delivery,
web dev :5173. Прогон без flake: 13 passed, 72/0.
Lab LCP на dev — информационный режим (`lab-lcp-over-budget`), не gate.

## Doc change и drift

- `No doc change: i18n refactor` — поведение и публичные тексты не
  менялись.
- Stale claims: нет; sprint trace обновляет SM (P2.1).
- Обещание теста: `product-form.test.ts`, `product-errors.test.ts`,
  `ProductFormFields.test.tsx`; существующий
  `AdminProductFormPage.test.tsx` — ссылка в
  [before](evidence/tdd-characterization-before.txt).
- Старые имена/будущее как текущее: none.
- d2-зона (`AdminProductsPage`, `ProductStatusBadge`, `ProductTable`,
  `ProductCards`) осталась с прежними строками и baseline-записями; её
  ключи в этом PR не добавлялись.

## Handoff

- Что осталось: review + merge координатором; после merge — обычный
  `pnpm verify`.
- Грабли: `ProductFormFields`/`product-form` — не React-модули, поэтому
  `t` импортируется из `@localhand/i18n` (как `cart/item-count.ts`);
  `AdminProductFormPage` использует `useTranslation` в каждом
  подкомпоненте.
- Открытые треды: `#task-4`, `#spec` — вопросов нет.
- Следующий шаг: review PR #96, merge.

## Блокеры

- Нет.
