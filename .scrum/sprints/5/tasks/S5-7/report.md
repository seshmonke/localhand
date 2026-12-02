# Report — S5-7: W3 text review

> **Context:** `status: done` · `updated: 2026-12-02` · `owner: Copywriter` ·
> `sprint: 5` · `task: S5-7` · `tier: T0` · `change: No spec change: review` ·
> links: [brief](brief.md) · [handoff](handoff.md) ·
> [review](../../../../reviews/S5-7-w3.md) ·
> [text review](../../../../../docs/tasks/text-review.md) ·
> [inventory](evidence/inventory.txt)

## 1. Статус

- **Готово, review-only.** W3-скоуп прочитан на 100%: 54 файла,
  7 648 строк; 216 markdown-ссылок проверено.
- Ветка `task/S5-7-w3-review`, base `8ef19e4`, claim `0baf219`.
- Публичные тексты, код, OpenSpec и `ru.ts` не менялись. Изменены
  review-артефакты и process/state: `text-review.md`, W3-строка
  `copy-decisions.md`, board/sprint/README, verify evidence.

## 2. Что сделано

1. Inventory W3: `AGENTS.md`, `docs/concept`, `docs/design`,
   `docs/quality`, `docs/stack` (README/ADR/integrations/runbooks),
   `docs/tasks` active/INDEX, `.scrum/README`, текущий
   `.scrum/sprints/5/sprint.md`; таблица surface → files → owner →
   priority → wave — в [review](../../../../reviews/S5-7-w3.md) §2.
2. Baseline `slop-check` + `motif-check` по всем 54 файлам, вывод — в
   `evidence/`; ручное Copywriter-чтение 100%.
3. Findings P0/P1/P2/P3 с file:line, owner, fix — в review §4–§7;
   claims и глоссарий — отдельно (§8–§9).
4. W3 status/evidence — в `docs/tasks/text-review.md` (только W3-строки).
5. Проверки: links, prettier, `pnpm check:public`; full `pnpm verify` —
   оркестратор, не этот PR.

## 3. Findings

| Severity | Count | Где |
| --- | ---: | --- |
| P0 | 0 | — |
| P1 | 1 | LLM data claims, owner/legal — `review §5` |
| P2 | 10 | voice/claims/term/stale facts — `review §6` |
| P3 | 13 | polish/duplicates/statuses — `review §7` |

**P1 (не правился):** `docs/stack/llm.md:15,21` и
`docs/concept/product.md:196-199` утверждают «промпты не хранятся и не
идут на обучение» / «снимает главный риск 152-ФЗ», хотя
`docs/stack/adr/0007-ai-agent.md:35-37` фиксирует отсутствие письменного
DPA/подтверждения и блокировку live-трафика с ПДн. Owner: Legal +
Architect. Статус: open, blocked owner/legal.

**P2 (кратко):** clichés и future-claims в `product.md`; устаревший H1
в `typography.md`/`typography-toolbox.md` после #106; `pending` аудита
102 после #103; «S3-2 ещё не реализован» в `integrations/cdek.md`;
«Нет postmortems» в `methodologies.md`; английский runbook
`manual-evidence-storage.md`; P2-строки в P3-разделе `backlog.md`;
«чекаут/checkout» вместо «оформление» в публичных docs.

**P3 (кратко):** verify-состав в `AGENTS.md`; «6 доков» в каноне;
штампы `является/данный/в рамках/не просто/осознанный`; `ПII`-опечатка;
W2/W3-диапазон в INDEX; дубль пагинации в backlog; устаревший статус
СДЭК в dated snapshot; `agent-eval.yml` как текущий; placeholder в
HTML-комментарии INDEX.

## 4. Проверки

| Проверка | Команда | Exit | Evidence |
| --- | --- | ---: | --- |
| Inventory/покрытие | `wc -l` + sha256 по 54 файлам | 0 | [inventory](evidence/inventory.txt) |
| Links | markdown-link checker (216 ссылок) | 0 actionable | [links](evidence/links-check.txt) |
| Slop baseline | `slop-check.sh` по 54 файлам | 1 (baseline) | [slop](evidence/slop-baseline.txt) |
| Motif baseline | `motif-check.sh` по 54 файлам | 1 (baseline) | [motif](evidence/motif-baseline.txt) |
| Prettier | `pnpm exec prettier --check` по review-файлам | 0 | [prettier](evidence/prettier-final.txt) |
| Public repo | `pnpm check:public` | 0 | [check-public](evidence/check-public.txt) |
| Full verify | `pnpm verify` | 0 | [orchestrator verify](evidence/orchestrator-verify.txt) |

Slop/motif exit 1 — ожидаемый baseline: 17 файлов/25 строк slop (из них
часть — технические омонимы и PUNCT по `!=`/`!==`/HTML-комментарию);
MOTIF `форм/врем/ритм/памят/пауз` и REPEAT доменных слов на длинных
docs — ложные, как зафиксировано аудитом 102. Triage — review §10.

## 5. Изменённые файлы

- `.scrum/reviews/S5-7-w3.md` — новый review artifact.
- `docs/tasks/text-review.md` — только W3 status/evidence.
- `.scrum/sprints/5/tasks/S5-7/report.md`, `handoff.md`, `evidence/`.
- Публичные тексты/код/OpenSpec/`ru.ts` — 0 изменений; process/state
  (`text-review`, W3-строка `copy-decisions`, `backlog`, `05-mvp`,
  board/sprint/README, verify evidence) — SM.

## 6. Осталось / блокеры

- **P1** — owner/legal B+C: docs — требования, не смягчаем; live AI/PII
  и публичный AI/claims блокируются до письменного DPA/legal; текст не
  менялся.
- **P2/P3** — host-владельцы применяют отдельными PR; в этом PR правок
  нет.
- **SM:** board/sprint/README, W3-строка `copy-decisions.md` и
  `text-review.md` обновлены; after merge — фактический статус.
- **Оркестратор:** full `pnpm verify` + `openspec validate --all --strict`
  — exit 0, strict 12/12; AC-106 закрыт; exact-head CI — на PR #151.
- **Copywriter:** запись W3 в `docs/design/motifs.md` после правок
  host-владельцев (или фиксация, что образов нет).
