# Review 108 — LEGAL-108 (eztgshop как источник юршаблонов)

> **Context:** `status: final` · `updated: 2026-11-29` · `reviewer: scrum-reviewer` ·
> `task: LEGAL-108` · `tier: T0 (docs, без изменения поведения)` ·
> `change: No spec change: docs/legal owner input` ·
> `PR: #108` · `base: main@04a0e8d` · `head: 4091699` (`1788d09` + `4091699`) ·
> links: [context](../../docs/legal/context.md) · [backlog](../../docs/tasks/backlog.md) ·
> [milestones](../../docs/tasks/milestones.md) · [DoD](../../docs/quality/dod.md) ·
> [public-repo](../../docs/quality/public-repo.md)

## Вердикт

**APPROVE.** P0/P1/P2 — нет, блокирующих 0. P3-1 и P3-2 закрыты;
P3-3 принят как исключение для уже открытой ветки. Новых блокеров нет.
Юридическая формулировка корректна: это запись owner input, а не готовый
юртекст; проверка юриста, права на исходные документы и отсутствие
дословного копирования вынесены в явные условия. Дословных фрагментов
eztgshop, ссылок на приватные документы, ПДн и секретов нет.

## Что изменилось с 1788d09

- `4091699` меняет только `docs/tasks/backlog.md` (5 добавлено / 2 удалено):
  критерий P0 теперь требует проверки юриста, подтверждения прав и
  отсутствия дословного копирования до публикации.
- PR #108 body дополнен `PBI: LEGAL-108`, `Tier: T0 docs/legal`,
  `No spec change` и `No text change`.
- Ветка остаётся `task/legal-source-eztgshop`; переименование не делаем.
- Итоговый diff к main: 18 добавлено / 2 удалено, только docs. Код,
  `openspec/specs/`, `.scrum/state.json`/`board.json` в PR не тронуты
  (локальные `.scrum`-изменения — bookkeeping вне PR).

## Проверка P3

### P3-1 — закрыт

- **Было:** PR body без task id, Tier, `No spec change`/`No text change`.
- **Сейчас:** PR body содержит `PBI: LEGAL-108`, `Tier: T0 docs/legal`,
  `No spec change: docs/legal owner input; поведение не меняется`,
  `No text change: internal legal/process docs; юртексты вне Copywriter
  scope`; файлы перечислены.
- **Остаток:** task-папки/brief/report/evidence нет. Для T0 docs это
  допустимо: evidence — diff, этот review и CI/локальные проверки.
  Не блокер; board/state со статусом `review` остаются локальным
  bookkeeping до отдельного коммита.

### P3-2 — закрыт

- **Было:** `docs/tasks/backlog.md:29-33` — критерий только «документы
  опубликованы, уведомление подано», юр-условия были лишь в «Источнике».
- **Сейчас:** `docs/tasks/backlog.md:29-34` — критерий:
  «юрист проверил; права на исходные документы подтверждены; дословного
  копирования нет; документы опубликованы, уведомление подано».
- **Сверка с контекстом:** `docs/legal/context.md:196-199` требует
  проверку юриста, права и отсутствие дословного копирования; формулировки
  совпадают по смыслу. Milestones `:92-94` даёт ту же рамку
  (152-ФЗ/СДЭК/цифровые товары).

### P3-3 — принят

- **Было:** `task/legal-source-eztgshop` не соответствует
  `task/<номер>-<краткое>` (`AGENTS.md:93`).
- **Решение:** текущую ветку не переименовываем; следующие — с номером
  задачи (`task/108-...`). Для уже открытого PR это приемлемое
  исключение, не блокер.

## Юр-формулировки и условия

| Требование | Итог |
|---|---|
| Это не юрконсультация | Да: `docs/legal/context.md:3-4` + «не готовый юридический текст» `:196`. |
| Нужна проверка юриста | Да: `:196-197`; backlog criterion `:30`. |
| Права на использование | Да: `:198-199`; backlog `:30-31`. |
| Адаптация под Local Hand/152-ФЗ/СДЭК/цифровые товары | Да: `:197-198`; milestones `:93-94`. |
| Нет дословного копирования | Да: `:199`; backlog `:31`; в диффе нет фрагментов eztgshop. |
| Нет ложных утверждений/обещаний | Да: legal-PBI остаётся `[ ]`; публикация и РКН не выдаются за сделанные. |
| Нет ссылок на приватные/чужие документы | Да: новых URL 0; eztgshop — имя источника, уже публично в ADR 0001/product.md. |
| Нет ПДн/секретов | Да: `check:public` 1032 файла, 0 нарушений. |
| Backlog/milestones/context согласованы | Да; критерий P0 теперь повторяет юр-условия контекста. |
| Docs-only | Да: 3 docs-файла; код/spec/state в PR не тронуты. |

## Drift check

- [x] Нет старых имён/путей/API: `eztgshop` уже используется в
      `docs/stack/adr/0001-stack.md` и `docs/concept/product.md`.
- [x] Доки не описывают будущее как текущее: owner input — источник,
      legal-PBI открыт, документы «не готовый текст».
- [x] Обещание теста без ссылки: тестов нет, T0 docs.
- [x] Код и чистовик совпадают: кода нет; `No spec change` обоснован.
- [x] Copywriter review: юридические тексты вне scope
      (`docs/tasks/text-review.md:46,133`); пользовательских строк нет.
- [x] Host-doc обновлён: `docs/legal/context.md`; backlog/milestones
      ссылаются, а не дублируют.
- [x] Trace: task `LEGAL-108` (локальный board) → change `No spec change`
      → PR #108 → review (этот файл) → evidence (diff + проверки) →
      status `review` (локально); PR body теперь несёт task id/Tier.
- [x] Дата: 30.11.2026 задана owner input и совпадает в
      context/backlog/milestones и с локальным board `updated_at`
      2026-11-30; расхождения между документами нет. Технический
      timestamp коммита — 29.11.2026 22:09 +0300; дату owner input он
      не опровергает.

## Проверки (head 4091699)

| Команда | Exit | Результат |
|---|---:|---|
| `git diff --check origin/main...HEAD` | 0 | clean |
| `node scripts/check-public-repo.mjs` | 0 | 1032 tracked files, no secrets/PII |
| `openspec validate --all --strict` | 0 | 9/9 passed |
| `prettier --check .` | 0 | clean; `docs` в `.prettierignore` |
| `prettier --ignore-path /dev/null --check` (3 файла) | 1 | Prettier хотел бы переформатировать существующие markdown-списки (включая затронутые строки), но `docs` в `.prettierignore`, поэтому это не гейт |
| `gh pr checks 108` | 1 | `verify` pass (1m27s); `review-gate` fail — нет label `reviewed` (ожидаемо до ревью) |
| `git diff --numstat origin/main...HEAD` | 0 | 9/0 + 5/2 + 4/0 = 18/2 |
| Новые ссылки в диффе | 0 | нет; относительных ссылок в изменённых файлах нет |

## Итог

APPROVE. P3-1/P3-2 закрыты, P3-3 принят; новых блокеров нет.
Юридические caveat’ы на месте, ложных обещаний и утечек нет, docs-only
подтверждён, `verify`/`check:public`/`openspec`/`diff-check` зелёные.
После APPROVE reviewer-of-record/SM выставляет label `reviewed`
(`review-gate` станет зелёным) и коммитит bookkeeping. Код не правился,
PR не мержился, этот review не коммичен.
