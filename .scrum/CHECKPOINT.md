# CHECKPOINT — Sprint 5 / 02.12.2026

> **Status: superseded** · текущая точка — [карта](README.md),
> [state](state.json), [board](board.json).
> **Причина:** длинная сессия, передача в новую сессию. Точка — merge train
> после #141. `main` зелёный, флаги off, незавершённая работа — только
> запланированные проверки/закрытие.
> **Owner:** SM/оркестратор.

## Состояние

- **Sprint 5, cycle 3**, `BUILDING`, stop false.
- **Feature-main:** `4d82aad` (#141 web cursor). Checkpoint PR добавит
  только `.scrum`/docs; код не меняется.
- `pnpm verify` на `4d82aad`: exit 0 — web 388, api 485, shared 185,
  strict 12/12; [лог](sprints/5/checkpoint-verify-4d82aad.txt).
- **WIP:** 0. Флаги lifecycle: off.

## Влито в main

- 08: #112 spec, #116/#119/#121/#122 foundation, #123 read path, #124 buyer
  actions, #126 seller ship, #129 server default-deny, #131 policies/exact
  replay, #133 C1 CDEK UI, #135 C2a manual track/ack, #138 C2b files UI,
  #139 D4 browser e2e/a11y.
- 09: #137 cursor spec, #140 API+shared, #141 web cursor navigation.
- Closes/checkpoints: #127, #130, #132, #134, #136.
- TDD enforcement Q1.1 deferred после целей S5 (owner 01.12.2026).

## Осталось инженерно

1. **09 D4/D7/D8:** browser e2e пагинации (buyer/seller 20+), preview
   smoke, seed 10k/p95; затем `openspec archive 09-orders-pagination` и
   strict validate. Оценка 2–4 ч.
2. **S5-4 / Q1.2:** contract-тесты web↔API, CI gate; ~1 ч.
3. **S5-7 / W3:** тексты публичных/процессных docs, Copywriter/slop/motif;
   1–2 ч.
4. **S5-8:** deflake CheckoutPage replay, i18n scanner limits, migration
   `57P01` flake; 1–2 ч.
5. **S5-1b / 11:** spec готов; PR/merge **после архивации 08**.
6. **Close Sprint 5:** verify, trace, retro, state CLOSED; после
   инженерных пунктов.

## Долги / residual

- 08 archive: A7/A7a retention/erasure, юрист, owner approval — внешний
  гейт. 08 не Done до этого.
- C2b: retention/orphan-retry server PBI (A7a), files flag off.
- 09: focus reset invalid/out-of-range P3; typography exceptions 320@200%
  и PBI-10 reflow; access-log raw cursor — accepted non-PII.
- D4: CDEK carrier-delivered browser e2e residual (fake provider); IDOR/
  cancel — API/authz tests; duplicate React key `OrderPage.tsx` — PBI.
- S5-8: migration `57P01` flake; CheckoutPage/i18n scanner debt.
- #128 — draft, вне merge train.
- Live S3/AV, лимиты/ключи, deploy, admin RBAC, DPA Selectel — owner.

## Worktrees / branches

- Основной checkout: `<repo>` (после checkpoint — актуальный main).
- Merged и не нужны для продолжения: `s5-1a-c2b-files`,
  `s5-1a-d4-e2e`, `s5-2-pagination-code`, `<tmp-worktree>/s5-2-api`.
- История: `task/S5-2-pagination` (full), `task/S5-2-pagination-spec`.
- Новые задачи — от актуального main; worktree на задачу.

## Как продолжить

```bash
cd <repo>
git fetch origin && git status -sb
pnpm verify   # с изолированной PostgreSQL 18 C.utf8
openspec list
```

Начать с **09 D4/D7/D8** (или Q1.2/W3/S5-8 при свободном WIP 1–2).
Перед работой прочитать `.scrum/README.md` → state/board → sprint → этот
checkpoint. Архив 08/09 и публикации — только после гейтов.
