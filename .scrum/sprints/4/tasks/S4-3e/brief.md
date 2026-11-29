# Brief: S4-3e — W2 Copywriter review

> **Context:** `status: active` · `updated: 2026-11-29` · `owner: Copywriter` ·
> `sprint: 4` · `task: S4-3e` · `change: No spec change: copy only` ·
> links: [sprint](../../sprint.md) · [plan](../../../../../docs/tasks/text-review.md) ·
> [voice](../../../../../docs/design/content.md) ·
> [W1 review](../../../../reviews/83-text-review-w1.md)

## Objective

W2-тексты уже в `packages/i18n/src/resources/ru.ts` (витрина, магазин,
карточка, корзина, auth, App/dev, админка магазина/товаров). Нужен
Copywriter review **по каталогу**, не по JSX: голос, глоссарий, ложные
обещания, повторы, слоп; решения — таблицей key → current → proposed.

## AC

- [ ] Buyer-facing отчёт: `buyer-copy-review.md` — все W2 buyer/admin
  строки просмотрены (181 buyer / 315 admin), вердикт по каждой группе.
- [ ] Admin-facing отчёт: `admin-copy-review.md`.
- [ ] `slop-check` + `motif-check` прогнаны, команды/exit в отчётах.
- [ ] P1 (ложные обещания, смысл, глоссарий) отделены от P2/P3.
- [ ] Behavior/owner/legal пункты (категории, stats, demo-ссылка,
  «Без комиссии», «приведёт покупателей») — PBI, не T0-правки.
- [ ] Код не меняется; правки применяет отдельный worker в T0 PR.

## Входы

- `packages/i18n/src/resources/ru.ts` — единственный источник значений.
- `tmp/w2/buyer.txt`, `tmp/w2/admin.txt` — извлечение.
- `docs/design/content.md`, `docs/design/motifs.md`,
  `.opencode/skills/scrum-crew/references/copywriting.md`.
- W1 precedent `.scrum/reviews/83-text-review-w1.md`.

## Выход

- Отчёты в `.scrum/sprints/4/tasks/S4-3e/`; таблица с severity.
- Вердикт: APPROVE / CHANGES; счётчики P1/P2/P3.
- Топ-5 проблем и предлагаемые точные замены.

## Границы

- Только чтение кода/каталога; писать только отчёты S4-3e.
- Не трогать state/board/specs, не менять `ru.ts`, не коммитить.
