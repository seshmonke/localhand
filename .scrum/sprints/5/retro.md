# Sprint 5 retro — MVP foundation

> **Context:** `status: done` · `updated: 2026-12-18` · `owner: SM` ·
> `sprint: 5` · `task: —` · `change: 08-order-lifecycle (archived), 11-order-cancel-refund` ·
> links: [sprint](sprint.md) · [review](review.md) · [PR #178](https://github.com/seshmonke/localhand/pull/178)

Дата: 18.12.2026.
Закрытие: #178 merged `007d287`; Sprint 5 CLOSED.

## Что сработало

- **Решения владельца разблокировали внешние гейты:** 18.12.2026
  зафиксированы A7/A7a (retention/erasure/FK), C4 (seller ack),
  D5 (owner-approved тексты/политики), D4/D6 (делать самим), S5-6/11
  (owner-approved без fake «lawyer approved»). Это позволило закрыть
  08 и перенести 11 в `main`.
- **Малые PR + последовательный merge train:** #116–#176 шли по одному
  сценарному срезу; каждый с независимым review и `pnpm verify`; после
  merge — повторный verify (B6/C5/D6/D7/архив).
- **Evidence-дисциплина:** verify-change 100/100 с реальными тестами;
  D4 negative controls; C6 реальный RED `break-words`; D7 preview smoke
  с JSON LCP; архивы и ссылки проверялись скриптом.
- **Архив и ревью поймали drift:** второй раунд review архива 08 нашёл
  рассинхрон README/state/board/INDEX, а review 11 — противоречия
  partial/digital/owner-open; всё исправлено до merge.
- **Единый писатель состояния и durable task-папки:** каждая задача
  оставила brief/report/handoff/evidence и review-артефакт; `/tmp` не
  использовался как хранилище.

## Что мешало

- **Долгие внешние ожидания и растущий объём:** owner/legal/AV/live
  решения пришли только 18.12; значительная часть работы — проверки,
  аудит и документация уже написанного кода, а не новая функциональность.
- **Рассинхрон активных доков после merge:** несколько P2-раундов
  ревью (147/175/176) из-за ссылок, статусов и метаданных, которые
  обновлялись вручную после merge.
- **Локальное грязное дерево:** 18.12 материалы (deploy, docs, change 12,
  S5-6) сохранялись вне git до отдельного cleanup-PR #177; ручная
  синхронизация main → local занимала время и создавала риск дрейфа.
- **Preview только локальный:** собранный preview smoke есть, но
  задеплоенного preview-стенда/field RUM нет; внешний live-контур
  (OTP/payments/CDEK/AV/S3) остаётся выключенным.
- **Просроченные postmortem actions:** 4 действия postmortem 01
  (encoded-path log redaction) с сроком 09.12.2026 не закрыты и
  перенесены в P1-долг.

## Действия

| Действие | Owner | Когда проверим |
|---|---|---|
| До live/public закрыть внешние гейты 08: внешний AV-сканер, live S3 smoke, числовой retention, формальный legal review/DPA/публикация, field RUM; флаги manual/files держать off до допуска | owner / legal / DevSecOps | до live/public (Sprint 6+) |
| Sprint 6 (только по команде владельца): реализовать `11-order-cancel-refund` PR A–E и `MVP-ACCOUNT`/change 12 по tasks; закрыть 4 просроченных postmortem actions и `MVP-INFRA-SEC` `default` group | Architect / Backend / Frontend / QA | Sprint 6 review |
| Не держать уникальные материалы вне git: следующие решения и артефакты фиксировать в main/PR сразу; локальные черновики не смешивать с кодом | SM | Sprint 6 planning |

## Action closure

- [x] Sprint 4 action 1 (дефлейк `CheckoutPage` replay): закрыто #150
  (20/20 web+migration) — [S5-8 report](tasks/S5-8/report.md).
- [x] Sprint 4 action 2 (evidence с base/head/командой/exit): улучшено,
  применяется в задачах 18.12 (verify/orchestrator-verify/post-merge).
- [x] Sprint 4 action 3 (i18n scanner limitations): закрыто #150
  (policy + tests).
- [~] Sprint 4 action 4 (08/09/Q1.1/Q1.2/W3): 08 archived, 09 archived,
  Q1.2 top-level merged, W3 reviewed; Q1.1 отложен владельцем 01.12.2026.
- [~] Sprint 4 action 5 (live/owner gates): deploy `localhand.store`
  выполнен 18.12 вручную (OTP/payments/CDEK off); юридические тексты
  owner-approved 18.12; формальный legal review, live-ключи, AV/S3,
  field RUM — остаются внешними гейтами.
- [ ] Postmortem 01 actions (P1, 4): срок 09.12.2026 прошёл — перенесены
  в P1-долг/бэклог; owner Backend/Security/SM/QA, проверить в Sprint 6.

## Debt budget

| Показатель | План | Факт |
|---|---:|---:|
| Доля спринта на долг | — (не задан) | не измерялась; основная доля — внешние гейты/legal |
| P3 с owner/сроком | ≥ 1 | 12+ в `docs/tasks/backlog.md` (включая `order.error.title` NBSP, 25.12.2026) |

- Решения по P3: P3 с owner/сроком зафиксированы в
  `docs/tasks/backlog.md`; новые P3 из 08 — `order.error.title` NBSP
  (Copywriter/Frontend, 25.12.2026); PBI-10 320@200% уже в бэклоге.
- Внешние гейты и отложенные пункты не считаются Done; они перечислены
  в [review](review.md) и бэклоге.

## Postmortems

| Инцидент | P0/P1 | Postmortem | Actions closed |
|---|---|---|---|
| Encoded-path log redaction bypass (`09`, P1) | P1 | [01-log-redaction-encoded-path.md](../../../docs/quality/postmortems/01-log-redaction-encoded-path.md) | fix #145; 4 action открыты/просрочены → P1-долг |
| P0/P1 в Sprint 5 (08/11/12) | — | Нет P0/P1 | N/A |

## Метрики

- Sprint Goal: достигнут в согласованном объёме; Q1.1 отложен
  владельцем 01.12.2026, внешние гейты — backlog/owner.
- Merged PR в периоде 30.11–18.12.2026: 55+ (включая docs/state);
  ключевые — #110–#176; cleanup #177 merged; closeout #178 — этот PR.
- Tests на close: web 433, API 549, shared 219, i18n 4; OpenSpec
  `--all --strict` 14/14 (после change 12-плана); `pnpm verify` exit 0.
- Change 08: 45/45, verify-change 100/100 записей; preview LCP
  632/856/1008/748 ms; axe C6 40/0, D4 28/0.
- Change fail rate: 1 P1 (log redaction, fix #145), 0 P0; CI verify
  зелёный на всех merge PR.
- Cycle time: не измерялся (нет данных по задачам); WIP не превышал 1–2.
- Ceremony % / cost per merged task: не измерялись (бюджет
  `budget.json` = null); цикл закрыт без превышения WIP.
