# Report — S5-1a-d5

> **Context:** `status: done` · `updated: 2026-12-18` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-1a-d5` · `change: 08-order-lifecycle` ·
> `base: origin/main 5342f6c` · `tier: T0/T1 docs`
> OpenSpec: `No spec change: документация проверок/решение legal backlog`.

## 1. Результат

D5 закрыт как docs-only: раздел 08 `docs/quality/threat-model.md` сверен с
фактическими API/UI/e2e-тестами, добавлены недостающие ссылки, убраны
устаревшие пометки «(plan)»/«owner QA D5», зафиксировано решение
владельца 18.12.2026 по legal backlog в threat model, ADR 0008 и одной
строке `copy-decisions.md` C4. Код, тесты, миграции, спеки и
`tasks.md` не менялись; коммитов/PR нет.

## 2. Что сделано

- `docs/quality/threat-model.md` (раздел 08):
  - заголовок проверок → `A1/A2/B/C/D1–D3; browser D4-срез`;
  - добавлены UI C1/C4/C5 (`OrderPage`, `AdminDeliveryCard`,
    `OrdersPage`, `AdminOrdersPage`) и browser D4-срез
    (`lifecycle-flow`, `lifecycle-a11y`, `perf.spec.ts:124`);
  - API-ссылки B5c/D2/D1/D3/A7/A7a/B6 сохранены и сверены по строкам;
  - L4: `SELLER_ACK_POLICY` `2026-12-18-seller-ack` (owner-approved
    18.12.2026, текст `admin.deliver.manual.ackLabel`, C4),
    `BUYER_TERMS_POLICY` (owner-approved 18.12.2026), формальный legal
    review — backlog/isolated session (D5), не оферта, флаги off;
  - остаточные риски: убраны «seller hash синтетический (все нули)» и
    «legal review OPEN», добавлен legal backlog (owner-approved, нет
    юридического заключения, DPA/публикация — отдельный допуск);
  - security review #112 и terms-policy bullet обновлены под актуальную
    пару; metrics residual — owner DevSecOps, отдельный PBI до close 08.
- `docs/stack/adr/0008-order-lifecycle.md`: контекст, Manual delivery,
  новый раздел `Legal backlog (решение владельца 18.12.2026, D5)`,
  последствия и проверки; ссылки на copy-decisions C4 и terms-policy.
- `docs/design/copy-decisions.md`: одна строка в C4 — решение владельца
  18.12.2026 (owner-approved тексты/политики, формальный legal review в
  бэклоге/изолированной сессии D5, не оферта, флаги off, DPA/публикация —
  отдельный допуск).
- `evidence/d5-audit.md`: L1–L12 → тесты file:line/статус, таблица
  «Проверки» (включая A/B/B5c/B6/C/D1–D4/D5), Security review #112,
  список добавленного и удалённых устаревших пометок, legal backlog,
  верификация ссылок.
- `evidence/link-check.txt`: 543 line-points проверены, `bad=0`;
  12 markdown-ссылок целы.
- `evidence/checks.txt`: вывод `format:check`, `check:public`,
  `openspec validate --all --strict`, `git diff --check`.

## 3. AC

- [x] AC-1: аудит ссылок threat model 08 в `evidence/d5-audit.md`
  (L1–L12 + Проверки → тест file:line/статус); добавлены UI C1/C4/C5,
  browser D4-срез; API B5c/D2/D1/D3/A7/A7a/B6 сверены; без дублей и
  ложных claims.
- [x] AC-2: убраны «(plan)», «owner QA D5 до close», «legal review OPEN»,
  «seller hash синтетический (все нули)»; D5-пункт заменён фактической
  ссылкой/статусом.
- [x] AC-3: legal decision 18.12.2026 отражён в threat model (L4,
  security review #112, остаточные риски) и ADR 0008: `admin.deliver.manual.ackLabel`
  + `SELLER_ACK_POLICY` `2026-12-18-seller-ack` + `BUYER_TERMS_POLICY`
  актуальны/owner-approved; формальный legal review — backlog/isolated
  session (D5); не оферта; флаги manual/files off; DPA/публикация —
  отдельный допуск; подтверждение юриста не заявлено.
- [x] AC-4: ADR 0008 обновлён (legal backlog/owner decision), одна строка
  в `copy-decisions.md` C4; другие docs не тронуты.
- [x] AC-5: `pnpm format:check` exit 0; `pnpm check:public` exit 0;
  `pnpm openspec:validate` (`openspec validate --all --strict`) exit 0;
  `git diff --check` exit 0; ссылки проверены скриптом
  (`evidence/link-check.txt`, bad=0); абсолютные пути не добавлялись.
- [x] AC-6: doc change: threat model + ADR (+ одна строка copy-decisions);
  `No spec change: документация проверок/решение legal backlog`.

## 4. Проверки

См. `evidence/checks.txt` и `evidence/link-check.txt`.

- `pnpm format:check` — exit 0 (`All matched files use Prettier code style!`).
- `pnpm check:public` — exit 0 (`1833 tracked files, no secrets/PII patterns found`).
- `pnpm openspec:validate` — exit 0 (`12 passed, 0 failed`).
- `git diff --check` — exit 0.
- Link check — `TOTAL line-points-ok=543 bad=0`; markdown links `ok=12`.
- Полный `pnpm verify` — оркестратор (T0 docs; код/тесты не менялись).
- D5 не перезапускал тесты; строки и файлы сверены с кодом на базе
  `5342f6c`.

## 5. Осталось

- Review не-автора и PR/merge оркестратором (исполнитель не коммитил и
  не пушил).
- D4 browser e2e остаётся `[ ]` в `tasks.md`: существующий срез покрывает
  manual lifecycle + axe 320/1440 light/dark; carrier buyer confirm в
  браузере, 404 и preview LCP — открыты.
- Формальный legal review — в бэклоге/изолированной сессии (D5); DPA и
  публикация условий — отдельный допуск; числовой срок хранения не
  установлен.

## 6. Блокеры

Нет.
