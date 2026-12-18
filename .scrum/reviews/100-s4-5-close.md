# Review: PR #100 — Sprint 4 close (S4-5), re-review

> **Context:** `status: approved` · `updated: 2026-11-29` ·
> `owner: reviewer (не автор)` · `sprint: 4` · `task: S4-5` ·
> `change: No spec change: i18n refactor` ·
> `base: main@756b42a` · `head: task/S4-5-close@3d3d81a` · `PR: #100` ·
> links: [PR #100](https://github.com/seshmonke/localhand/pull/100) ·
> [brief](../sprints/4/tasks/S4-5/brief.md) ·
> [report](../sprints/4/tasks/S4-5/report.md) ·
> [handoff](../sprints/4/tasks/S4-5/handoff.md) ·
> [evidence](../sprints/4/tasks/S4-5/evidence/) ·
> [i18n 100%](../sprints/4/i18n-100.md) ·
> [ADR 0006](../../docs/stack/adr/0006-i18n.md) ·
> [DoD](../../docs/quality/dod.md) · [prior #98](98-s4-4-shared-sms-meta.md) ·
> [prior #99](99-s4-3e-copy-edits.md)

## Вердикт

**APPROVE.** P0/P1/P2 — **0**; P3 — **5** (doc/evidence sync, не код).
Повторное ревью head `3d3d81a`: diff `e5d1e98..3d3d81a` — только
docs/evidence (20 файлов), код `apps/`/`packages/`/`scripts/`/CI/specs
не менялся. P2.1/P2.2 закрыты; P2.3 в summary закрыт. Остались P3:
`report.md` AC-таблица, `i18n-100` verify-блок, stale `build-after.txt`,
HEAD в handoff/report. Merge — не автору; P3 можно закрыть до merge или
следующим docs-PR с owner/сроком.

## Закрыто по P2

- **P2.1 — review/retro merged/status.** `review.md:3,8` — `status: review`
  + «close pending merge #100»; `review.md:64`/`retro.md:73` — merged
  **#87–#99 (13 PR)**, #100 open; `review.md:44` — S4-4
  `common.notSpecified`, S4-5 заменил на `delivery.missingValue`.
  `review.md`/`retro.md` получили context headers. **Закрыто.**
- **P2.2 — report/handoff больше не отрицают review/retro.**
  `report.md:27` — «review/retro добавлены SM в `e5d1e98`; close packet
  fixes — `a10717c`»; `handoff.md:11` — база `756b42a`; `:15` —
  review/retro `e5d1e98`. **Закрыто** (остался P3 по HEAD).
- **P2.3 — bundle/diff/check:public.** `bundle-delta.txt` — base
  `756b42a` `DFqvCTss` 709743/194098; head `DGtI7CBY`
  **709706 raw / 194079 gzip**, delta **−37/−19**; PR body синхронен.
  `git-diff-check.txt` — `0`; независимо `git diff --check
  756b42a..3d3d81a` — **exit 0**. `verify.txt` — check:public
  **954/0**; `review.md:93` — 954. **Закрыто в summary.** Остались P3:
  `report.md:48` и stale `build-after.txt`.

## P3 (не блокируют; owner/до merge или docs-PR)

1. **`report.md:48` AC-таблица всё ещё `+5 B raw / −3 B gzip`.**
   `report.md:24` и `bundle-delta.txt` уже дают **−37/−19**; строка 48
   противоречит им. Действие: заменить на `−37 B raw / −19 B gzip`.
   Owner: author/S4-5, до merge.
2. **`report.md:21` / `i18n-100.md:31` — «API 396» в `pnpm verify`.**
   Финальный `evidence/verify.txt:82` — **225 passed | 171 skipped
   (396)**: DB-тесты пропущены без `DATABASE_URL_TEST`. Отдельный
   `pnpm --filter @localhand/api test` с чистой БД на `3d3d81a` —
   **396/396**, targeted `shipment.manual.db.test.ts` — **2/2**;
   поэтому split-brain доказан, но строка 21/31 выдаёт отдельный прогон
   за `pnpm verify`. Действие: подписать «225 passed/171 skipped +
   DB run 396/396» или перегенерировать `verify.txt` с
   `DATABASE_URL_TEST`. Owner: author/SM, до merge.
3. **`build-after.txt:16` — старый `_MkumHMT` 709.74 kB.** Summary и
   фактический build `3d3d81a` — `DGtI7CBY` **709706 B / 194079 B**.
   Действие: обновить raw-лог или убрать его, чтобы не противоречил
   `bundle-delta.txt`. Owner: author, до merge.
4. **`handoff.md:62` — HEAD `a10717c`,** фактический head —
   **`3d3d81a`** (`record final head`). `report.md:27` тоже называет
   close fixes `a10717c`. Действие: указать `3d3d81a` (или
   `a10717c + docs 3d3d81a`). Owner: author/SM, до merge.
5. **`report.md:11` — «Коммит `af70f60`»** (code commit) и `:27` —
   `a10717c`; финальный head `3d3d81a` не указан. Действие: добавить
   финальный head в summary. Owner: author/SM, до merge.

## Проверки (команды и exit)

Ревью в отдельном worktree @ `3d3d81a`; PR-код не правил. Команды —
на чистой БД `localhand_s45_r2_test`.

| Команда / проверка | Exit | Результат |
|---|---:|---|
| `git diff --name-only e5d1e98..3d3d81a -- apps packages scripts .github openspec .scrum/state.json .scrum/board.json .scrum/README.md .scrum/sprints/4/sprint.md` | **0** | пусто: код/спеки/state/board/README/sprint/CI не менялись |
| `git diff --check 756b42a..3d3d81a` | **0** | чисто |
| `pnpm verify` @ `3d3d81a` (без `DATABASE_URL_TEST`) | **0** | check:public **954/0**; i18n **657/0/35**; API **225 passed / 171 skipped (396)**; web **284/284**; shared **161/161**; i18n **4/4**; OpenSpec **9/9** |
| `pnpm --filter @localhand/api test` с чистой БД | **0** | **396/396** (43 files) |
| `pnpm --filter @localhand/api test src/delivery/shipment.manual.db.test.ts` | **0** | **2/2**; `cityName/pointAddress/recipientName = "Не указан"` |
| `pnpm check:i18n` | **0** | 657 keys / 652 usages; baseline **0**; 35 allowlisted; deadKeys 0 |
| independent build `3d3d81a` | — | `DGtI7CBY` **709706 B raw / 194079 B gzip**, delta **−37/−19** к `DFqvCTss` 709743/194098 |
| e2e/axe/LCP | — | код не менялся после `e5d1e98`; независимые прогоны на `e5d1e98`: **13 passed**, axe **88/0**, preview **556/784/964 ms** enforced |
| `gh pr checks 100` | — | `verify` **pass** 1m37s; `review-gate` fail — нет label `reviewed`, ожидаемо до APPROVE |

## Drift / scope

- **P2.1/P2.2** закрыты; **P2.3** закрыт в summary, остались P3 1–3.
- **Старые имена:** `common.notSpecified` в коде — 0; исторически
  остался в S4-4 docs, review корректно разделяет S4-4/S4-5.
- **Будущее как текущее:** review/retro — `status: review`, #100 open;
  `i18n-100.md:3` — `status: review`; корректно.
- **Trace:** task S4-5 → PR #100 → review/retro `e5d1e98` → close fixes
  `a10717c` → final `3d3d81a`; P3.4/P3.5 — только номер HEAD.
- **Scope:** `openspec/`, state/board/README/sprint, CI — не тронуты;
  code+tests **102** (без evidence/allowlist), <600; откат — revert
  squash, схемы/данные не меняются.
- **T2-гейты:** задача T0; threat model/mutation/SAST/RUM не применимы.
  Ослабления тестов/CI нет; Product RED воспроизведён, DB-тест 2/2.

## Итог

**APPROVE.** P0/P1/P2 — 0. P2.1/P2.2 закрыты, P2.3 summary закрыт;
P3 1–5 — doc/evidence sync с owner и сроком до merge/docs-PR. Код,
axe, preview LCP, split-brain, verify и 100% gate на `3d3d81a`
подтверждены независимо. Merge — не автору.
