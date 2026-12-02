# Handoff — S5-7 W3 text review

> **Context:** `status: active` · `updated: 2026-12-02` · `owner: Copywriter` ·
> `sprint: 5` · `task: S5-7` · `change: No spec change: review` ·
> [brief](brief.md) · [text review](../../../../../docs/tasks/text-review.md)

## Read-back (до первой правки)

**Понял:** S5-7 — review-only волна W3: 100% публичных и процессных docs
по голосу, глоссарию, ложным обещаниям, slop/motif и ссылкам. Публичные
тексты, код, state/board/OpenSpec/`ru.ts` в этом PR не меняются;
findings получают owner/приоритет и применяются host-владельцами
отдельно. P0/P1 claims — owner/legal, не правятся самовольно.

**Делаю:**
1. Inventory W3-скоупа: `AGENTS.md`, `docs/*/README.md`, `docs/concept`,
   `docs/design`, `docs/quality`, `docs/stack` (README/ADR/runbooks),
   `docs/tasks` active/INDEX, `.scrum/README` текущего спринта;
   таблица surface → files → owner → priority → wave.
2. Baseline `slop-check.sh` + `motif-check.sh` по W3 docs, вывод — в
   `evidence/`; ручное Copywriter-чтение 100% файлов.
3. Findings P0/P1/P2/P3 с `file:line`, owner, fix; ложные обещания
   (сроки/цены/гарантии/«бесплатно»/«безопасно») и расхождения
   глоссария — отдельно.
4. Review artifact `.scrum/reviews/S5-7-w3.md`; W3 status/evidence в
   `docs/tasks/text-review.md` (только W3-строки).
5. Проверки: links, prettier на изменённых review-файлах,
   `pnpm check:public`; full `pnpm verify` — оркестратор.
6. Commit только своих файлов; без push/PR/merge.

**Не трогаю:** публичные/процессные тексты по существу, `docs/legal`,
`docs/private`, архивы, старые спринты, код/API/БД, state/board/README
спринта, `openspec/specs/`, `ru.ts`, чужие task-папки.

**Стоп-условие:** P0/P1 ложное обещание/claim или спор о голосе —
фиксирую finding с owner/legal и не правлю; 3 неудачи — эскалация
owner/Copywriter council.

## Состояние

- Claim: `0baf219` (docs(scrum): claim S5-7 W3 text review), base `8ef19e4`.
- Ветка: `task/S5-7-w3-review`.
- Сделано: inventory 54 файла / 7 648 строк, baseline slop/motif, ручное
  чтение 100%, review artifact, W3 status/evidence, checks, commit.
- Findings: P0 0 / P1 1 / P2 10 / P3 13; P1 — owner/legal, не правился.
- Evidence: [report](report.md), [review](../../../../reviews/S5-7-w3.md),
  `evidence/` (inventory, slop, motif, links, prettier, check:public).
- Проверки: links — 0 actionable; prettier — 0; `pnpm check:public` — 0;
  full `pnpm verify` — exit 0, strict 12/12; AC-106 закрыт.
- Дальше: exact-head CI и merge; после merge — sprint review/retro;
  host-владельцы — P2/P3 отдельными PR; P1 — owner/legal.
- P1 LLM data claim: owner decision B+C — docs — требования, не
  смягчаем; live AI/PII и публичный AI/claims блокируются до письменного
  DPA/legal; публичный текст не менялся.
