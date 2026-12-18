# Review: PR #125 — S5-RESEARCH-entities (T0 docs), final

> **Context:** `status: approved` · `updated: 2026-11-30` ·
> `owner: scrum-reviewer (не автор)` · `sprint: 5` ·
> `task: S5-RESEARCH-entities` · `change: No spec change: research only` ·
> `base: main@661335a` · `head: task/S5-research-entities@0af0614` ·
> `PR: #125` ·
> links: [PR #125](https://github.com/seshmonke/localhand/pull/125) ·
> [brief](../sprints/5/tasks/S5-RESEARCH-entities/brief.md) ·
> [report](../sprints/5/tasks/S5-RESEARCH-entities/report.md) ·
> [research](../sprints/5/tasks/S5-RESEARCH-entities/research.md) ·
> [DoD](../../docs/quality/dod.md)

## Вердикт

**APPROVE.** P0 — 0; P1 — 0; P2 — 0; P3 — 2. Оба P2 круга 2 закрыты:
backlog-ссылки резолвятся из `docs/tasks/` в корень и дают 0 broken;
CDEK edge-case `:296` исправлен на `11–19, 21–22`, `grep '11–22'` = 0.
Link-check 14/0, check:public 0, diff-check 0, CI `verify` pass. Остались
две P3-косметики: trust-label eBay в A.3 и счётчик строк в PR body.

## Закрытие P2 круга 2

| Пункт | Статус | Доказательство на `0af0614` |
|---|---|---|
| B1 backlog links | **closed** | `docs/tasks/backlog.md:46-47` — `../../.scrum/...`; link-check 4 md + sprint = **14 checked, 0 broken**, exit 0. |
| B2 CDEK `11–22` | **closed** | `research.md:296` — `refused 11–19, 21–22`; `grep '11–22'` = 0; 20 остаётся только в `DELIVERED + partial 20` (`:294`). |

## Закрытие круга 1 и P3

| Пункт | Статус |
|---|---|
| brief links 5×`..` | **closed** — link-check 0. |
| `09-completion-dispute` | **closed** — D9 `12-completion-dispute`/`13-seller-terms`; `grep 09-completion` = 0. |
| CDEK `NOT_DELIVERED` range | **closed** — `:171-175` и `:296`; partial 20 = `DELIVERED`. |
| D10 10 → 15 | **closed** — `:832`; §10 = 15. |
| platform не сторона | **closed** — brief `:32-33`, report `:14-15`; §5 `:576` и checkout `:680` уточнены. |
| board/state/sprint trace | **closed** — board `S5-RESEARCH-entities`/review/#125; sprint trace `:21`; state note `:10`; S5-c-a `done`. |
| report 1021 → 1025 | **closed в report** — `report.md:10` = 1025; PR body всё ещё 1021 — P3-2. |
| S18/S27 notes | **частично** — S18 `:989` и S27 `:998` помечены; A.3 eBay всё ещё `подтверждено` — P3-1. |

## P3 (не блокируют)

1. **A.3 eBay trust-label.** `research.md:200` — `подтверждено`
   официальной политикой, хотя S27 `:998` теперь пишет «страница отдаёт
   Security Measure, сверить». Поставить в A.3 `частично`/`сверить` или
   сослаться на доступный источник; §1.4 `:124` тоже упоминает только
   Ozon/Amazon, не eBay.
2. **PR body счётчик строк.** PR body говорит `1021 lines`, фактически
   `wc -l research.md` = **1025** (report уже исправлен). Обновить PR
   body или писать «~1000».

## Проверки (команды и exit)

| Команда / проверка | Exit | Результат |
|---|---:|---|
| `git diff 661335a..0af0614 --check` | **0** | clean |
| `git diff 661335a..0af0614 --numstat` | **0** | 12/3 + 2/1 + 54/0 + 29/0 + 1025/0 + 2/2 + 8/0 = **1132 additions**, 6 deletions; code/tests 0 |
| `node scripts/check-public-repo.mjs` | **0** | 1207 tracked, 0 secrets/PII |
| `prettier --check` (project config) | **0** | docs/.scrum ignored by `.prettierignore` |
| `prettier --check --ignore-path /dev/null` research/backlog/sprint | **1** | docs/.scrum не входят в CI-гейт; не блокер |
| ad-hoc link-check brief/report/research/backlog/sprint | **0** | checked 14, **broken 0** |
| `python3 -m json.tool` board/state | **0/0** | valid JSON |
| `gh pr checks 125` | — | `verify` **pass** 1m20s; `review-gate` fail (нет label `reviewed`, ожидаемо до APPROVE) |
| `grep -rn '11–22\|09-completion'` | **1** (no match) | P2 закрыты |
| `wc -l research.md` | — | **1025**; report 1025, PR body 1021 — P3-2 |
| `curl -L` CDEK S2 / 289 / 290 / 152 / ЗоЗПП / 7-П / ПП 54 / Яндекс | **0** | факты не менялись с круга 1; eBay/Ozon/S18 — P3-1 |

Полный `pnpm verify` локально не запускался (worktree без install);
CI `verify` на head **pass** 1m20s. `review-gate` красный до label —
обычное состояние.

## Drift check

- [x] Старые имена/пути/API: `11–22`, `09-completion`, `1021` в report
      отсутствуют; PR body 1021 — P3-2; backlog-ссылки ведут в корень.
- [x] Будущее как текущее: задача помечена `post-close council` в
      board/sprint; state BUILDING — это текущая фаза, не противоречие.
- [x] Обещание теста = ссылка: тестов нет; §7.2 — рекомендации.
- [x] Код и чистовик: code/spec/11 не тронуты; current-state claims
      сверены с 08 design/ADR 0004/0005/scopes.
- [x] Copywriter/slop/motif: shipped copy нет; draft §D.2 — черновик,
      перед использованием нужен Copywriter/legal review.
- [x] Метрики/размеры/API не скопированы; report/PR body count — P3-2.
- [x] Host-doc: backlog обновлён; `No spec change: research only;
      поведение не меняется` в brief `:5`.
- [x] Trace task → No spec change → PR #125 → review → research/report →
      ready-for-council; board/sprint/state полны.
- [x] Размер: 1132 additions; code+tests 0; T0 docs, в допуске.
- [x] Нет ослабления тестов/CI; секретов/PII нет; check:public 0.
- [x] Откат: revert squash; docs/state only.
- [x] A11y/perf: N/A; T2: N/A.

## Итог

APPROVE. P2 нет; P3-1/P3-2 — косметика до консилиума. Research,
agenda, backlog PBI и trace состоятельны; код не правился, PR не
мержился, review не коммичен. После merge — board/sprint статус
`done`/`merged` и `verify` на main.
