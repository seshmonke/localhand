# Memo 106: роль Typographer — нужна ли

> **Context:** `status: proposal` · `updated: 2026-11-29` · `owner: Methodology Auditor` ·
> `task: 106` · `tier: T0` · `change: No spec change: methodology memo` ·
> links: [roles](../../.opencode/skills/scrum-crew/references/roles.md) ·
> [cycle](../../.opencode/skills/scrum-crew/references/cycle.md) ·
> [DoD](../../docs/quality/dod.md) · [105 Copywriter](105-hero-linebreak-copywriter.md) ·
> [105 Designer](105-hero-linebreak-designer.md) · [copywriting](../../docs/design/copywriting.md)

## 0. Готовность
Full-порог: 4 спринта, 55 merge, 158 events, 4 retro (`.scrum/events.jsonl`, `.scrum/sprints/*/retro.md`). Прошлого аудита нет; baseline 105: 1 дефект H1, 2 memo, 0 merged fix, 0 assertions на переносы H1. Это decision memo, не полный аудит.

## 1. Факты
- **Дефект измерен:** H1 на 1440 — 5 строк, «И»/«В» в конце; на 1024 — 6 строк и разрыв «СЕКОНД-/ХЕНД»; на 320 — те же хвосты (`105-designer` §2).
- **Фикса нет:** `MarketplacePage.tsx:123` всё ещё `text-balance ... lg:text-7xl`; `ru.ts:391` без NBSP; 0 merged fix по 105.
- **Два memo противоречат:** Copywriter (`final`, T0) — NBSP при рендере, не в `ru.ts`, оставить `text-balance`, 3 строки, 60 px на 1440; Designer (`proposal`, T1) — NBSP в `ru.ts`, убрать `text-balance`, `text-pretty`, 5 строк, 72 px на 1440 и 60 px на 1024 (`105-*` §3–4). Оба с DOM-замерами, без арбитра.
- **Зона не назначена:** Designer владеет «дизайн-системой, токенами, потоками, состояниями, a11y» (`roles.md:400`), но не типографикой; Copywriter владеет текстом и «не верстает» (`roles.md:464`). Переносы/NBSP/hyphenation/widow не названы ни в одной карточке.
- **Гейта нет:** DoD — a11y, тексты, perf (`dod.md:52–58`), без типографики; review-шаблон имеет «Design», но не line-break check; PR-шаблон — только скриншоты 320/1440. `layout.spec.ts` проверяет overflow и геометрию на 320/768/1440 (`:18–23, 50–64`), скриншоты — артефакты, не assert (`:348`); `pnpm verify` не запускает e2e (`package.json:25`), CI — только `verify` (`ci.yml`).
- **Артефакта и trace нет:** нет `docs/design/typography.md`; `copywriting.md` кончается §8; в `copy-decisions.md` нет записей о переносах/NBSP; 105 нет в `board.json`, `events.jsonl`, `.scrum/sprints/4/tasks/`; оба memo — в `.scrum/reviews/`, без brief/handoff и durable evidence.
- **Стоимость:** 15 карточек + 3 on-demand hats (`SKILL.md:65,72`); WIP 1–2, потолок 6 (`:134`); церемонии ≤20–25% (`:82`); 5 subagent-промптов (`.opencode/agents/`). Постоянная роль = карточка + промпт (если subagent) + planning/review почти каждого UI-PBI.
- **Карта:** README — Sprint 4 `CLOSED`, active tasks «нет»; в `board.json` `TEXT-102-P1` в `review`. На вывод не влияет, но trace неполон.

## 2. Три системные находки
1. **Не назначена зона, а не не хватает роли.** Root cause: карточки описывают домены, но не craft-поды; типографика в щели Designer/Copywriter. Proposal: Designer — A/R, `docs/design/typography.md` — host-файл. Owner: Designer. Метрика: 100% UI-PBI с typography-AC/evidence.
2. **Нет детектора регресса.** Root cause: гейты вокруг поведения/a11y/perf; line breaking не проверяется тестом или review. Proposal: line-box assertions + PR-чекбокс + DoD/review. Owner: QA. Метрика: 0 escaped typography defects за спринт.
3. **Нет решения и trace.** Root cause: `reviews/` используется как мастерская дизайна; два memo, нет board/task/PR, нет правила конфликта. Proposal: один host-файл, одно решение, 105 — в board/task. Owner: SM. Метрика: 0 конфликтующих memo на задачу; trace полон.

## 3. Варианты
| Вариант | Оценка |
|---|---|
| (a) Designer владеет | **Да.** Типографика — часть дизайн-системы; есть токены, a11y, responsive. Минимальная стоимость. |
| (b) Copywriter+Designer joint | **Только для правил, не для A.** Joint ownership уже дал два противоречащих memo; один A обязателен. |
| (c) On-demand hat | **Нет как постоянный режим.** Срабатывает почти на каждом UI-PBI; станет де-факто ролью без дейли. |
| (d) Чек-лист/гейт без роли | **Да, обязательно.** Самый дешёвый детектор; без owner'а (a) дрейфует. |
| (e) Внешний специалист | **Разово, не роль.** Один аудит rulebook/105; постоянная роль не нужна. |

**Вывод:** отдельная роль не нужна. Достаточно (a)+(d); (b) — только совместное написание правил; (c) — не брать; (e) — разовый консультант. Если владелец хочет named specialist — только hat, не постоянная роль.

## 4. RACI
| Шаг | R | A | C | I |
|---|---|---|---|---|
| Правила `typography.md`: scale, measure, line-height, tracking, hyphenation, widow/orphan | Designer | Designer | Copywriter, Architect, Frontend | PO, QA |
| Семантика переносов: где рвать группу, NBSP-лексикон | Copywriter | Copywriter | Designer | PO |
| Где хранить NBSP: i18n vs render helper | Architect | Architect | Designer, Copywriter, Frontend | PO |
| Реализация CSS/компонента/helper | Frontend | Designer (spec) | Copywriter | QA |
| Автотест line boxes / ширины | QA | QA | Frontend, Designer | PO |
| Визуальная приёмка | Designer | Designer | Copywriter | PO |
| Текстовая приёмка (слова не изменились) | Copywriter | Copywriter | Designer | PO |
| Ревью-гейт и evidence | Reviewer | PO (ACCEPT) | QA, Designer | SM |

**Границы.** Designer: типографика, кегль, ширина колонки, переносы, визуальный QA; не переписывает слова. Copywriter: слова, смысловые границы, NBSP-лексикон; не пишет CSS и не выбирает `text-balance` vs `text-pretty`. Architect: хранение NBSP/helper, i18n-контракт; не вкус. Frontend: код и тесты; не политика. QA: детектор и матрица ширин; не дизайн. Reviewer: проверяет evidence, не становится типографом. PO: приоритет и ACCEPT; не правила.

## 5. Влияние
- **WIP:** роль не создаёт слот; 1–2 код-WIP остаются. Постоянная роль добавит review-очередь почти на каждом UI-PBI, не ускорив код.
- **Церемонии:** +0 при (a)+(d); role добавит planning/review на большинстве UI-PBI и съест 20–25%.
- **Merge train:** +1 чекбокс и автотест, без нового approval-шага. Роль с вето/ревью сериализует merge train.
- **Скилл:** 4–5 правок существующих карточек/assets вместо новой карточки+промпта; меньше ручной поддержки и drift.
- **Overlap / «два дизайнера»:** при роли высокий; уже наблюдается Copywriter vs Designer. Третий голос без единого A даст третье memo. При (a)+(d) — низкий.
- **Цена гейта** (минуты на PR) — `not measured`; измерять на первом UI-PBI Sprint 5.

## 6. Если всё-таки да — минимальный вариант
- **Hat, не роль:** `Typographer` on-demand, только display-type PBI (H1/H2, hero, landing, type scale). Нет дейли, бэклога, вето; исполняет Designer/worker, read-only review — Reviewer.
- **Артефакты:** `docs/design/typography.md` (правила, шкала, measure, line-height, tracking, hyphenation, widow/orphan, NBSP-лексикон, матрица 320/360/390/640/768/1024/1280/1440, примеры, источники); `copywriting.md` §9 — ссылка, не дубль; `copy-decisions.md` — решение по NBSP и 105; `dod.md` — строка типографики.
- **Гейты:** brief — typography AC/evidence; review — line-break check; PR — чекбокс `Typography: 320/768/1024/1440, no hanging И/В, no hyphen split, last line ≥ 1/3`; `layout.spec.ts` — line-box assertions (последнее слово строки, `СЕКОНД-`, ширина последней строки, overflow); visual snapshots — опционально, не пиксельный гейт.
- **Skill:** `roles.md` — Designer владеет типографикой, Copywriter не верстает, QA — line-box, Reviewer — чек, Frontend — реализация; `cycle.md` — planning/review; `assets/brief.md`, `assets/review.md`, `assets/pr.md`; новый `references/typography.md` или host-файл. Новый subagent не нужен.

## 7. Если нет — что вместо
- Назначить Designer A/R; добавить `docs/design/typography.md`; один разовый внешний review rulebook/105; правило конфликта: Designer — механика, Copywriter — слова, Architect — хранение NBSP, PO — приоритет; запись в `copy-decisions.md`.
- Закрыть 105: одно решение, один PR, evidence, board-строка. Не оставлять два memo как «истину».
- Добавить гейт: DoD + review + PR + `layout.spec` line-box assertions; `layout.spec` в CI или в обязательный evidence UI-PR (сейчас e2e не в `verify`/CI).
- Метрика: escaped typography defects, conflicting memos/task, % UI-PR с typography evidence, time-to-decision. Baseline 105: 1 / 2 / 0% / >1 день.

## 8. Рекомендация
**Не внедрять отдельную роль.** Взять (a)+(d), разово (e); (b) — только для совместного rulebook; (c) — не брать. Уверенность: **высокая (0.8)**. Причина: дефект один, а провал — в неassignрованной зоне и отсутствии гейта; роль не добавляет экспертизы (все агенты — одна модель), но добавляет overlap и церемонии. Если после гейта за 2 спринта/5 UI-PBI escaped typography defects ≥3 или conflicting memos ≥2 — вернуться к hat.

**3 действия:**
1. **Designer:** `docs/design/typography.md` + решение по 105 (NBSP, scale, target lines). Срок: до Planning Sprint 5, предлагаемая дата 2026-12-02.
2. **QA + Frontend:** line-box assertions в `layout.spec.ts` на 320/768/1024/1440 + PR-чекбокс; включить в CI или обязательный evidence UI-PR. Срок: первый UI-PBI Sprint 5.
3. **SM + PO:** DoD/review/brief/PR-чекбокс + RACI-строка в `roles.md`; отдельный PR между спринтами, решение владельца. Срок: до Planning Sprint 5.

**Ожидаемый эффект:** 105 закрывается одним PR; новые UI-PBI не проходят без typography-evidence; конфликтующие memo не появляются.

**Следующий аудит:** через 2 спринта или 5 UI-PBI проверить 0 escaped typography defects, 100% UI-PR с evidence, 105 закрыт, 0 конфликтующих memo. Если владелец всё же введёт hat и эффекта не будет два аудита — удалить hat.

Не менял: код, скилл, спеки, state/board. Новый файл — только этот memo.
