# TEXT-102-DOCS — handoff

> **Context:** `status: ready-for-review (round 2)` · `updated: 2026-11-29` ·
> `owner: Copywriter` · `task: TEXT-102-DOCS` · `tier: T0` ·
> `change: No spec change: docs/voice` · branch `task/TEXT-102-docs` ·
> PR [#102](https://github.com/seshmonke/localhand/pull/102).
> links: [report](report.md) · [brief](brief.md) ·
> [copywriter review](../../reviews/102-docs-copy-review.md) ·
> [copywriting](../../../docs/design/copywriting.md) ·
> [decisions](../../../docs/design/copy-decisions.md) ·
> [audit 102](../../reviews/102-full-copy-audit.md).

## Следующему

1. **Повторное ревью не-автора.** Сверить закрытие 6 P2 Copywriter и 3 P2
   Scrum; проверить, что P3.2 честно помечен частичным, а P1 аудита 102
   не выдан за применённый.
2. **Evidence.** `pnpm verify` 0, prettier `--ignore-path /dev/null` 0,
   check:public 972, diff-check 0, link-check 96/96; slop 6 доков — 0,
   memo/audit — ожидаемый exit 1 как source review; motif — диагностика,
   исключение канона в журнале.
3. **Merge squash** после `reviewed`; повторный `pnpm verify` после merge.
   PR не мержить автору. Добавить label `reviewed`: без него
   `review-gate` красный — это ожидаемо.
4. **Следующий T0-copy PR:** применить P1 `marketplace.sellers.cta` —
   «Стать продавцом», кнопку включить; затем P2 (9) и P3 (29) аудита 102
   по строке с evidence, парные ключи вместе, тесты/e2e 1:1. В
   TEXT-102-DOCS это не входит.
5. **W3 — Sprint 5:** публичные и процессные docs; voice/glossary —
   `content.md`, система — `copywriting.md`, решения — `copy-decisions.md`;
   архивы и старые спринты не переписывать.

## Закрыто в раунде 2

- Роли в тезисе: у вещи — продавец и цена, следующий шаг — у покупателя.
- Buyer-пример: «пункт выдачи», не «ПВЗ»; memo и Error-шаблон
  синхронизированы.
- Анти-слоп: codex §4 — чёрный список, copywriting §5 — 5 продуктовых
  правил; дословного дубля нет.
- manualReview: «пока идёт проверка, новый платёж создать нельзя».
- Статусы журнала: `applied` / `accepted` / `pending`; seller CTA —
  `accepted`, код ещё disabled.
- Evidence: brief-ссылки исправлены, link-check включает brief/memo/audit,
  prettier запущен с `--ignore-path /dev/null`; реальные exit/цифры в
  отчёте.
- Два источника правды: «полная таблица» включает товар/вещь; «дублей
  нет» заменено на «пересечения — только ссылки».
- P3: 11 из 12 закрыты; P3.2 — частично (3 поверхности в §3, 3 примера
  ещё пересекаются с §6).
- P3 quick wins Scrum re-review: AGENTS-стек одной фразой, report 96,
  text-review `--all --strict` и PBI/cross-key caveat, дубль «Вы» убран,
  «Без комиссии» — owner/legal, motif-исключение синхронизировано,
  review `superseded`/`addressed in 6fb5173`.

## Открытые решения

- PBI-1: `kind="notFound"` для 404 вместо «Пусто» — Frontend/Design.
- PBI-2: digital в v1 — Product/PO; до решения текст не убираем.
- PBI-3: гейт входа на checkout или условный note — Web.
- PBI-4/PBI-6: канал связи с продавцом/поддержкой — Product/Support.
- PBI-5: stats из данных, фильтр категорий, demo в prod — PO/data.
- PBI-7: дедуп ключей и cross-key assertion — Architect/S4-5.
- Срок кода в SMS (5 минут): текущие 58 / 1 сегмент, с добавлением —
  77 / 1 сегмент; решение owner.

## Evidence

- `evidence/verify.txt` — сводка `pnpm verify`, exit 0.
- `evidence/prettier.txt`, `check-public.txt`, `diff-check.txt`,
  `link-check.txt` — exit 0.
- `evidence/slop-check.txt` — 6 доков, exit 0;
  `slop-check-source.txt` — memo/audit, ожидаемый exit 1.
- `evidence/motif-check.txt` — 6 доков, диагностика;
  `motif-check-source.txt` — memo, ожидаемый exit 1.
- `evidence/link-check.mjs` — воспроизводимая проверка ссылок.
