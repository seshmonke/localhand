# Report: S5-DOCS-size — PR size policy 1000 ± 200

> **Context:** `status: ready-for-review` · `updated: 2026-11-30` ·
> `owner: SM` · `sprint: 5` · `task: S5-DOCS-size` ·
> `change: no spec change` ·
> links: [brief](brief.md) · [verify](evidence/verify.txt) ·
> [methodologies](../../../../docs/quality/methodologies.md) ·
> [AGENTS](../../../../AGENTS.md) · [map](../../../README.md)

## Итог

- `AGENTS.md`: PR **1000 ± 200** code+tests; до 1200 additions — допуск;
  больше 1200 — split или owner-approved исключение.
- `docs/quality/methodologies.md` §2: допуск ±200, подсчёт не изменился;
  A1 #116 1121 и A2 #119 1044 — в допуске; нижняя граница не минимум.
- `.scrum/README.md`: next gate B API → C UI → D e2e → archive 08 → 11;
  WIP 2; active S5-1a/S5-1b/S5-6; ссылки на 08 и ADR 0007.
- `sprint.md`: trace S5-1a #116/#119, S5-1b ждёт archive, S5-5 merged;
  cycles 2–5 обновлены.
- `board.json`: S5-1b без PR #112, status waiting; S5-1a #119 + B API.
  `state.json`/`events.jsonl`: S5-DOCS-size, B API.

## Проверки

| Команда | Exit | Результат |
|---|---:|---|
| `pnpm verify` | 0 | shared 170, web 287, api 242 pass / 180 skipped (нет `DATABASE_URL_TEST`), build, OpenSpec 11/11 |
| `prettier --check` (5 md) | 0 | all matched |
| `node scripts/check-public-repo.mjs` | 0 | 1153 files, 0 secrets/PII |
| `git diff --check` | 0 | чисто |
| links | 0 | methodologies/08/ADR 0007/brief резолвятся |

Кода и поведения не менял; 08/11 спеки не трогал. Baseline i18n не
затронут (0).

## Риски

- Никаких: T0 docs; политика уже применена к A1/A2, здесь только
  фиксация и синхронизация карты.
- Владелец может уточнить нижнюю границу; сейчас записано, что <1000
  всегда допустимо.
