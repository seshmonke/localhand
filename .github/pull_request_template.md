## Задача / change

- PBI или OpenSpec change:
- Tier: T0 / T1 / T2
- Что меняется:
- Чего явно не делаем:

## Проверка

- [ ] `pnpm verify` — вывод и exit code приложены (включая `check:public`)
- [ ] Если менялось поведение — OpenSpec change валиден
- [ ] TDD evidence заполнен ниже (для T1/T2); для T0 — N/A
- [ ] Contract-тесты при изменении API/shared; T2: TDD/contract/property/threat model блокируют; mutation/SAST — nightly/ручной до Q1.0–Q1.6; SLO-дизайн/логи обязательны, alert/RUM — именованное owner-исключение до активации; после Q1.0–Q1.6 — блок (field RUM — до публичного запуска)
- [ ] Threat model/SAST обновлены для T2; SLO/логи для критического пути
- [ ] Скриншоты/видео для UI (320 и 1440), ПДн замазаны
- [ ] `Text:` пользовательские/публичные тексты — Copywriter review не-автора +
      `slop-check` + `motif-check`; ссылка или `No text change: <причина>`
- [ ] `Typography: checked 320/768/1024/1440 + 200%` для display
      (H1/H2, hero, CTA); light/dark, overflow, widow/orphan, последняя
      строка ≥ 50% и ≥ 2 слов; иначе `No typography change: <причина>`.
      Чек-лист —
      [toolbox](https://github.com/seshmonke/localhand/blob/main/docs/design/typography-toolbox.md),
      [skill](https://github.com/seshmonke/localhand/blob/main/.opencode/skills/typography/SKILL.md)

## TDD evidence (T1/T2)

- RED: команда, имя теста, вывод/ссылка на упавший commit или CI
- GREEN: команда, вывод
- REFACTOR: тесты остались зелёными, поведение не менялось
- Для T0: N/A — docs/copy без изменения поведения

## Ревью

- [ ] Автор ≠ ревьюер
- [ ] Ревьюер проверил спеку/AC и код
- [ ] Добавлен label `reviewed` (без него `review-gate` красный)

## Риски

- Деньги/ПДн/безопасность:
- Исключения из TDD/гейтов (owner, срок):
- Откат:
