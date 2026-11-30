# Report: S5-DOCS-size — PR size policy 1000 ± 200

> **Context:** `status: ready-for-review` · `updated: 2026-11-30` ·
> `owner: SM` · `sprint: 5` · `task: S5-DOCS-size` ·
> `change: no spec change` ·
> links: [brief](brief.md) · [verify](evidence/verify.txt) ·
> [methodologies](../../../../../docs/quality/methodologies.md) ·
> [AGENTS](../../../../../AGENTS.md) · [map](../../../../README.md)

## Итог

- `AGENTS.md`: PR **1000 ± 200** code+tests; до 1200 additions — допуск,
  меньше — всегда допустимо; больше 1200 — split или owner-approved
  исключение.
- `docs/quality/methodologies.md` §2: гейт `>1200 — split/исключение`;
  подсчёт additions не изменился; A1 #116 — 1100 additions (1121 с
  deletions), A2 #119 — 1044; нижняя граница не минимум.
- Skill refs синхронизированы: `scrum-crew/references/git-quality.md`,
  `roles.md` — 1000 ± 200 / >1200, без старого «≤1000».
- `.scrum/README.md`: next gate B API → C UI → D e2e → archive 08 → 11;
  WIP 1 (B API), S5-1b waiting; active S5-1a/S5-1b/S5-6; ссылки на 08 и
  ADR 0007; ссылка на 11 убрана до merge (была битой).
- `sprint.md`: trace S5-1a #116/#119, S5-1b ждёт archive, S5-5 merged,
  S5-DOCS-size #120; cycles 2–5 обновлены.
- `board.json`: S5-1b без PR #112, status waiting; S5-1a #119 + B API.
- `state.json`/`events.jsonl`: merge #111/#112/#114/#116/#119 с реальными
  `mergedAt`; решение о допуске ±200; S5-DOCS-size.

## Проверки

| Команда | Exit | Результат |
|---|---:|---|
| `pnpm verify` | 0 | shared 170, web 287, api 242 pass / 180 skipped (нет `DATABASE_URL_TEST`), build, OpenSpec 11/11 |
| `prettier --check` (6 md) | 0 | all matched |
| `node scripts/check-public-repo.mjs` | 0 | 1155 files, 0 secrets/PII |
| `git diff --check` | 0 | чисто |
| link-check (изменённые md) | 0 | 0 broken; methodologies/AGENTS/map/08/ADR 0007 резолвятся |

Кода и поведения не менял; в 08 `tasks.md` обновлён только A8 (size),
спеки 08/11 не менялись. Baseline i18n не затронут (0).

## Риски

- Никаких: T0 docs; политика уже применена к A1/A2, здесь только
  фиксация и синхронизация карты.
- Нижняя граница не минимум: PR меньше 1000 всегда допустим.
