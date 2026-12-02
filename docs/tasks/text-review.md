> **Context:** `status: active` · `updated: 2026-11-29` · `owner: SM` ·
> `sprint: — (W3 — Sprint 5)` · `task: TEXT-102-DOCS` · `change: No spec change: process/voice` ·
> links: [INDEX](INDEX.md) · [copywriting](../design/copywriting.md) ·
> [content](../design/content.md) · [decisions](../design/copy-decisions.md) ·
> [audit 102](../../.scrum/reviews/102-full-copy-audit.md) ·
> [copywriting codex](../../.opencode/skills/scrum-crew/references/copywriting.md)

# Text review wave

Статус: **W1 и W2 закрыты; W3 — reviewed 02.12.2026.** W1 — PR #83, W2 — PR #99;
сквозной аудит 102 (29.11.2026) — 657 ключей, вердикт CHANGES: P1 1 / P2 9 / P3 29 / PBI 7;
решения — в [copy-decisions.md](../design/copy-decisions.md). W3 — review-only:
54 файла / 7 648 строк, 0 P0 / 1 P1 / 10 P2 / 13 P3; P1 — owner/legal;
artifact — [S5-7-w3](../../.scrum/reviews/S5-7-w3.md). Owner: SM (процесс/волны);
voice reviewer: Copywriter. Дата: 29.11.2026; W3 — 02.12.2026.
Источник: решение владельца «добавить ревью всех текстов» + роль
Copywriter и анти-слоп в `scrum-crew` v0.6.0
(`.opencode/skills/scrum-crew/references/copywriting.md`).

## Волны

| Волна                                            | Статус                                           | Evidence                                                                                                                                                 |
| ------------------------------------------------ | ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| W1 — checkout, оплата, доставка, статусы, ошибки | CLOSED 28.11.2026                                | PR #83, [review 83](../../.scrum/reviews/83-text-review-w1.md)                                                                                           |
| W2 — витрина, заказы, админка, auth              | CLOSED 29.11.2026                                | PR #99, [buyer review](../../.scrum/sprints/4/tasks/S4-3e/buyer-copy-review.md), [admin review](../../.scrum/sprints/4/tasks/S4-3e/admin-copy-review.md) |
| Аудит 102 — все 657 ключей, meta/SMS             | CHANGES 29.11.2026 — 1 P1 / 9 P2 / 29 P3 / 7 PBI | [audit 102](../../.scrum/reviews/102-full-copy-audit.md)                                                                                                 |
| W3 — публичные и процессные docs                 | REVIEWED 02.12.2026 — 0 P0 / 1 P1 / 10 P2 / 13 P3 | [review S5-7](../../.scrum/reviews/S5-7-w3.md), [evidence](../../.scrum/sprints/5/tasks/S5-7/evidence/)                                                  |

## Цель

Все пользовательские и публичные тексты говорят одним голосом, называют
вещи одинаково, не обещают лишнего и не звучат как пресс-релиз. Каждое
изменение текста проходит ревью Copywriter и проверки `slop-check` +
`motif-check`.

## Скоуп

| Слой             | Что входит                                                                                                 | Приоритет |
| ---------------- | ---------------------------------------------------------------------------------------------------------- | --------- |
| UI P0            | checkout, оплата, доставка, статусы заказа, ошибки/пустые/loading, 401/404/409/502                         | W1        |
| UI P1            | витрина, магазин, карточка, корзина, заказы buyer/seller, админка, auth                                    | W2        |
| Системные тексты | SMS/email (когда появятся), validation, dev-страницы, 404                                                  | W1–W2     |
| Публичные docs   | `AGENTS.md`, `docs/*/README.md`, `docs/concept`, `docs/design`, `docs/quality`, `docs/stack`, ADR/runbooks | W3        |
| Процессные docs  | `docs/tasks/*.md` (активные/индексы), `.scrum/README.md`, текущий sprint/task workspace                    | W2–W3     |
| OpenSpec specs   | read-only: user-facing формулировки проверяются, правки — только через OpenSpec change/archive             | W3        |

Вне скоупа: юридические тексты (владелец/юрист), архивные changes,
старые спринты и исторические sprint/task docs (только ссылки/индексы),
имена кода/API/БД, переводы. Корневой `README.md` появится отдельной
задачей и тогда войдёт в W3.

## Голос и глоссарий

- Профиль голоса, таблица терминов и правила употребления —
  [content.md](../design/content.md).
- Одна идея, три столпа, лексикон, анти-слоп, шаблоны и чек-лист —
  [copywriting.md](../design/copywriting.md).
- Принятые решения, PBI и исключения — [copy-decisions.md](../design/copy-decisions.md).
- Нет ложных обещаний: сроки, цены, гарантии, «бесплатно», «безопасно» —
  только с источником/фактом и решением owner.

## Метод

1. **Inventory.** `grep -RIn` по `AGENTS.md`, `apps/web/src`,
   `apps/web/index.html`, `docs`, `openspec/specs`, `.github`, `.scrum`;
   таблица `surface → files → owner → priority → wave`. Строки в коде —
   через компоненты/константы, не по одному файлу. `rg` не требуется.
   Маппинг: checkout/payment/delivery/errors → W1; витрина/заказы/
   админка/auth → W2; docs/README/content → W3; системные тексты
   (SMS/validation/dev/404) → W1–W2; `.scrum`/`docs/tasks` → W2–W3;
   `openspec/specs` — read-only, правки через change.
2. **Baseline.** `slop-check` + `motif-check` по текстовым файлам; ручное чтение
   Copywriter; список ложных обещаний и расхождений глоссария.
3. **W1 P0.** Checkout/оплата/доставка/статусы/ошибки; сначала
   ошибки и деньги, потом остальное. Малые PR по поверхности.
4. **W2 P1.** Витрина/карточка/корзина/заказы/админка/auth.
5. **W3 P2.** Публичные и процессные docs — Sprint 5. Voice/глоссарий —
   `docs/design/content.md`; система — `copywriting.md`; решения —
   `copy-decisions.md`; ссылки — `docs/design/README.md`. Архивы, старые
   спринты и исторические reviews не переписываются.
6. **Ongoing gate.** Новый/изменённый user-facing текст — Copywriter
   review не-автора + `slop-check` + `motif-check`; в PR — `Text:` или
   `No text change: <причина>`. Для `ru.ts` diff только значений, ключи
   не меняются; если меняются — отдельный PBI/миграция и cross-key
   проверка; тесты/e2e 1:1; парные ключи правятся вместе.

Правила PR: только текст/разметка, без изменения поведения; если текст
меняет смысл статуса/ошибки — сверить спеку и тесты; скриншоты 320/1440
для UI; axe/клавиатура для error/empty/loading; ПДн не в примерах.
`No text change: <причина>` — допустимый маркер для PR без текста;
`No doc change` остаётся для host-doc.

## AC программы

- [x] Inventory UI-поверхностей: 657 ключей `ru.ts`, 15 групп, meta/SMS
      (аудит 102); owner и приоритет — в отчёте.
- [x] W1: checkout/оплата/доставка/статусы/ошибки — 100% просмотрено,
      slop-check 0 на изменённых, ложных обещаний 0.
- [x] W2: витрина/карточка/корзина/заказы/админка/auth — 100%.
- [x] W3: публичные и процессные docs — 100%, архивы не переписаны;
      review 02.12.2026 — [S5-7-w3](../../.scrum/reviews/S5-7-w3.md).
- [x] PR-шаблон и DoD содержат text gate; Copywriter review не-автора.
- [x] Канон создан: `copywriting.md`, `content.md`, `copy-decisions.md`;
      связаны из `docs/design/README.md` и `AGENTS.md`.
- [x] Гейт действует: `slop-check` + `motif-check`;
      `No text change: <причина>` допустим.
- [x] PR TEXT-102-DOCS: `pnpm verify` 0, `openspec validate --all --strict` 9/9.
- [x] W3: `pnpm verify` + `openspec validate --all --strict` на W3 —
      exit 0, strict 12/12; [orchestrator verify](../../.scrum/sprints/5/tasks/S5-7/evidence/orchestrator-verify.txt).

## Роли

- **Copywriter** — голос, глоссарий, `copywriting.md`, `copy-decisions.md`,
  ревью, anti-slop; не переписывает чужие task/state, правки вносит host
  owner.
- **PO/owner** — обещания, цены, сроки; **Legal** — допустимость claims
  и приватность, вето на релиз.
- **SM** — план волн, WIP, evidence, ретро.
- **Reviewer не-автора** — проверяет text review и drift.
- **Frontend/Backend/Worker** — выносит строки, не меняет поведение.

## Метрики

- Slop hits на новых/изменённых строках: 0; baseline существующих
  hits — в inventory, не считается регрессией.
- Motif repeats на новых текстах: 0; общий образ не повторяется в
  следующих трёх текстах; слова-подписи — в `docs/design/motifs.md`.
- Ложные обещания/недоказанные факты: 0.
- Расхождения глоссария: 0.
- Покрытие ревью изменённых user-facing текстов: 100%.
- Возвраты из-за текста после merge: 0.

## Non-goals

- Массовый rewrite архива и старых спринтов.
- Юридические документы без владельца/юриста.
- Смена позиционирования/названия продукта.
- Новые продуктовые фичи.

## Evidence

- Inventory и baseline: аудит 102 (657 ключей), W1/W2 reviews.
- PR по волнам с `slop-check` + `motif-check` и ссылками на ревью.
- Канон: `docs/design/copywriting.md`, `content.md`, `copy-decisions.md`;
  PR-шаблон, DoD, `AGENTS.md`.
- W3 review 02.12.2026: [artifact](../../.scrum/reviews/S5-7-w3.md),
  [inventory/evidence](../../.scrum/sprints/5/tasks/S5-7/evidence/);
  P1 — owner/legal B+C (docs — требования, live AI/PII и публичный AI
  блокируются до DPA/legal; текст не смягчаем), P2/P3 — host-владельцы.
- Итоговый отчёт: метрики, остатки, owner — W3, Sprint 5.
