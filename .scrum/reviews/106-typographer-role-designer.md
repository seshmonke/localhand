# Memo: нужна ли роль Typographer

> **Context:** `status: proposal` · `updated: 2026-11-29` · `owner: Designer` ·
> `tier: T0 (process)` · `task: 106` · `change: No spec change: process proposal` ·
> links: [roles](../../.opencode/skills/scrum-crew/references/roles.md) · [DoD](../../docs/quality/dod.md) ·
> [design README](../../docs/design/README.md) · [H1 memo](105-hero-linebreak-designer.md)

## 1. Вердикт

**Отдельная роль не нужна. Нужен gate.** Designer должен владеть типографикой как частью дизайн-системы — это фиксируется в его DoD; Copywriter даёт семантику, но не утверждает переносы; независимую проверку делает существующий Reviewer по брифу, а не новая карточка.

Причина не в «дырке между ролями», а в Tier и DoD. H1 пришёл через T0-копирайт (`TEXT-102-T0`): T0 требует `verify` и text review; a11y — если UI, но переносы он не проверяет; отдельного typography/visual-гейта нет (`dod.md:8-13`). Если активация новой роли привязана к Tier/UI, T0 её обходит. Пока правило не привязано к display-ключам, Typographer пропустит регресс так же, как его пропустил Designer.

В скилле уже 15 карточек + on-demand hats, 12 слотов и церемонии ≤ 20–25% (`SKILL.md:65-76`). Новая карточка добавляет координацию, а не пропускную способность.

## 2. Граница

| Зона | Владеет | Не делает |
|---|---|---|
| **Designer** | токены, шкала, сетка/мера, композиция, иерархия, a11y, финальный визуальный аппрув | не пишет CSS вместо Frontend; не утверждает смысл слов |
| **Typography review** (бриф Reviewer, не роль) | переносы, NBSP, widow/orphan, hyphenation, display-набор, оптическая пунктуация, критерии visual QA | не меняет токены, слова, CSS и приоритет |
| **Copywriter** | слова, голос, смысловые пары, пунктуация, claims | не верстает и не утверждает переносы (`roles.md:464`) |
| **Frontend / QA** | реализация, line-box/screenshot-тесты, исполнение visual QA, гейт | не решают разбивку и не выбирают кегль |

Граница жёсткая: Typographer не получает композицию и шкалу — иначе это второй Designer. Designer не получает право менять слова — иначе это второй Copywriter. Copywriter может пометить «не разрывать „в одном месте“», но не выбирает, где стоит `<br>`.

## 3. Кто утверждает H1

**Designer — единственный approver разбивки.** Copywriter имеет семантическое вето: если перенос меняет смысл или ударение, он возвращает задачу; решает её Designer. Typography review — advisory, без вето. Joint-подпись не вводить: H1 уже показал, что «все немного отвечают» означает «никто не отвечает».

Регресс: Designer отвечает за правило и финальную проверку, Frontend — за автоматический тест, QA — за гейт. Для T0-правки display-ключа (`hero.title`, `poster.*`, заголовки лендинга) ревью Designer обязательно до merge; Copywriter не мержит такую правку один.

## 4. Дизайн-система

- `docs/design/typography.md` — один новый файл: display-шкала, мера, правила переносов, NBSP-словарь, widow/orphan-порог, hyphenation, uppercase-трекинг, поведение на 320/768/1440 и 200% zoom. Ссылка из `docs/design/README.md`, `layout-system.md` и `copywriting.md`; первый кейс — memo 105.
- Токены: `--font-display`, `--font-body`, `--text-display-*`. 33 px из H1 — либо документированная ступень display-шкалы, либо осознанный 36 px с 6 строками на 320; arbitrary class не тиражировать. Одноразовые значения в H1 — прямой путь к следующему рассинхрону.
- Компонент: `DisplayHeading` (или `text-display` recipe) задаёт `text-wrap: pretty`, `break-words`, max-measure и допустимые кегли. NBSP остаётся в `ru.ts`: это контентный типографический маркер, не свойство компонента.
- Проверки: Storybook short/long/uppercase; Playwright screenshots 320/768/1440, light/dark, 200% page zoom; line-box assertions (нет висячих `И`/`В`, последняя строка ≥ 50%, нет разрыва `СЕКОНД-`, нет overflow). Без теста роль не предотвращает регресс.

## 5. Риски

| Риск | Что произойдёт | Митигация |
|---|---|---|
| «Второй дизайнер» | Typographer спорит с Designer о кегле/композиции, два аппрувера | граница: только переносы и правила, без токенов/шкалы |
| Overlap с Copywriter | Copywriter начнёт «верстать» или подписывать переносы | семантика — Copywriter, разбивка — Designer |
| Лишний handoff | +1 ревью на каждый UI-PBI, merge train и церемонии растут | checklist в существующем ревью, не отдельная церемония |
| Новая карточка | ещё одна роль в плотном составе, больше координации | не добавлять; использовать Reviewer-бриф |
| T0-bypass | роль не активируется на copy-правке H1 | gate по ключу, независимо от Tier |
| Vague activation | «типографски сложный PBI» — всегда или никогда | точный триггер: display-ключи, новый шрифт, бренд-поверхность |
| Taste veto | субъективное «мне не нравится» блокирует merge | только проверяемые правила и тесты |
| Роль без тестов | регресс вернётся при следующей правке копии | screenshot/line-box тест — часть DoD |

## 6. Рекомендация и действия

**Без роли. Без новой on-demand карточки.** Designer + `typography.md` + Reviewer-бриф + тесты. Если после двух спринтов display-регресс всё равно пройдёт гейт — вернуться к on-demand hat, read-only, на один PBI, без вето; это исключение, не постоянная роль.

| # | Действие | Owner | Срок / evidence |
|---|---|---|---|
| 1 | Написать `docs/design/typography.md` и display-checklist; добавить ссылку в `docs/design/README.md`; внести display QA в owns/DoD карточки Designer (согласовать с владельцем скилла) | Designer | до следующего planning; doc + ссылки |
| 2 | Ввести `DisplayHeading`/`text-display` и Playwright line-box + screenshots 320/768/1440, light/dark, 200% | Frontend + QA | в PR правки H1; тесты и скриншоты |
| 3 | Добавить в DoD UI-PBI пункт «display-типографика проверена» для display-ключей независимо от Tier; независимую проверку — через Reviewer-бриф | PO + SM | следующее planning/ретро; diff DoD + review-артефакт |

Скилл, роли и `state` в этом memo не меняются: это предложение владельцу, не правка процесса.
