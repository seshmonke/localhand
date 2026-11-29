# TEXT-102-DOCS — report

> **Context:** `status: ready-for-review` · `updated: 2026-11-29` ·
> `owner: Copywriter` · `task: TEXT-102-DOCS` · `tier: T0` ·
> `change: No spec change: docs/voice` · branch `task/TEXT-102-docs` ·
> base `main@a6c24fa` · docs commit `3ea16dc` ·
> PR [#102](https://github.com/seshmonke/localhand/pull/102).
> links: [brief](brief.md) · [editorial system](../../reviews/102-editorial-system.md) ·
> [audit 102](../../reviews/102-full-copy-audit.md) ·
> [copywriting](../../../docs/design/copywriting.md) ·
> [decisions](../../../docs/design/copy-decisions.md) ·
> [content](../../../docs/design/content.md) ·
> [text review](../../../docs/tasks/text-review.md).

## Статус

Готово к ревью не-автора. Копирайтинг стал документированной частью
репозитория: канон, журнал решений, сокращённый voice/glossary, ссылки и
PR-гейт. `ru.ts`, код, state/board и specs не менялись. P1/P2/P3 аудита
102 не применялись — это следующий T0-copy PR.

## Что сделано

| Файл | Изменение |
|---|---|
| `docs/design/copywriting.md` | 137 строк: одна идея, три столпа, голос в действии, лексикон, анти-слоп, 11 шаблонов, 10 вопросов ревью, формат `TEXT-<id> · key · current → proposed · rule · evidence · owner`, границы legal/dev/provider/seed/API/OpenSpec |
| `docs/design/copy-decisions.md` | 83 строки: W1, W2, аудит 102, решение владельца 29.11.2026, PBI-1…7, формат и границы |
| `docs/design/content.md` | 69 строк: профиль голоса + 20 терминов; правила, шаблоны и анти-слоп — ссылками, без дублей |
| `docs/design/README.md` | ссылки на copywriting и copy-decisions |
| `AGENTS.md` | `docs/design/*` в разделе «Документация»; PR-гейт `Text:` / `No text change:`, diff только значений `ru.ts`, парные ключи, исключения в журнале |
| `docs/tasks/text-review.md` | W1/W2 CLOSED, аудит 102 DONE, W3 — Sprint 5; AC и Evidence обновлены |

Решение владельца: онбординг продавца открыт → `marketplace.sellers.cta`
= «Стать продавцом», кнопка включена, ведёт на вход, после входа
открывается `/admin`; `app.openShop` остаётся. Причина: код онбординга
работает, «Скоро» и выключенная кнопка лгали. Статус `accepted`,
применение — в T0-copy PR.

## Проверки

| Команда | Exit | Результат | Evidence |
|---|---:|---|---|
| `pnpm verify` | 0 | typecheck, lint, format, check:public 967, check:i18n 657/652, shared 161, i18n 4, web 284, API 225 passed / 171 skipped, build, OpenSpec 9/9 | `evidence/verify.txt` (сырой лог не коммитится: абсолютные пути) |
| `pnpm exec prettier --check` по 8 файлам | 0 | All matched files use Prettier code style | `evidence/prettier.txt` |
| `pnpm check:public` | 0 | 969 tracked files, no secrets/PII | `evidence/check-public.txt` |
| `git diff --check` | 0 | clean | `evidence/diff-check.txt` |
| `node evidence/link-check.mjs` | 0 | 69 relative links | `evidence/link-check.txt` |
| `slop-check.sh` по 8 файлам | 1 | только `copywriting.md`: цитирует чёрный список (строки 80, 82, 86); остальные 7 файлов чисты | `evidence/slop-check.txt` |
| `motif-check.sh` | 1 | `copywriting.md`: MOTIF «форм» = «формальность/формат», REPEAT доменных слов; канон не один текст | `evidence/motif-check.txt` |
| CI PR #102, job `verify` | 0 | 1m44s, `pnpm verify` на `66b27c3` | [run 46277132298](https://github.com/seshmonke/localhand/actions/runs/46277132298) |
| CI PR #102, job `review-gate` | 1 | нет label `reviewed`; ожидаемо до ревью не-автора | [run 46277132271](https://github.com/seshmonke/localhand/actions/runs/46277132271) |

Исключения `slop-check`/`motif-check` для канона записаны в
`copy-decisions.md`; site copy проверяется без исключения. `pnpm verify`
запускался на docs commit `3ea16dc`; после него добавлены только report/handoff.

## AC

| AC brief | Итог | Доказательство |
|---|---|---|
| `copywriting.md` ≤ ~160 строк: идея, 3 столпа, голос, лексикон, анти-слоп, шаблоны, чек-лист, формат review, границы | PASS | 137 строк, §1–§8 |
| `copy-decisions.md`: W1, W2, аудит 102, owner decision, PBI | PASS | 83 строки, таблицы W1/W2/102/PBI |
| `content.md` — voice/glossary + ссылки, без дублей | PASS | 69 строк, 8 параметров голоса, 20 терминов |
| `README.md`, `AGENTS.md` — ссылки и PR-гейт | PASS | README 7 ссылок; AGENTS §Документация |
| `text-review.md` — W1/W2 done, W3 Sprint 5, 102 записан | PASS | волны, AC, Evidence |
| Оба memo в `.scrum/reviews/` | PASS | `102-editorial-system.md`, `102-full-copy-audit.md` |
| Ссылки живые; prettier; check:public; diff --check | PASS | 69/69 ссылок, все exit 0 |
| `ru.ts`, код, state/board/specs не тронуты | PASS | `git show --stat 3ea16dc` — только `AGENTS.md`, `docs/` и `.scrum/tasks/`; `ru.ts` вне диффа |

## Риски и остатки

- Функциональный риск нулевой: только docs, поведение и строки UI не
  менялись.
- Главный остаток — P1 не применён: `marketplace.sellers.cta` всё ещё
  «Скоро: стать продавцом» (disabled), пока нет T0-copy PR. Решение
  владельца зафиксировано, код ждёт.
- P2/P3 аудита 102 — 9 + 29 находок, `planned`; W3 — Sprint 5.
- PBI-1…7 остаются `open` у продуктовых owner; текст не обещает канал,
  digital, статистику или трафик до решения.
- PR не мержить: нужен review не-автора.
