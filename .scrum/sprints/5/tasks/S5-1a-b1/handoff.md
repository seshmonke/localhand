# Handoff: Task S5-1a-b1 — lifecycle API core (B1)

> **Context:** `status: done` · `updated: 2026-11-30` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-1a-b1` · `change: 08-order-lifecycle` ·
> links: [brief](brief.md) · [report](report.md) · [evidence](evidence/)

## Сделано

- Worktree `<worktree>`, ветка `task/S5-1a-b1-api` от
  `main 6c063c0`; commit — `git log -1` (SHA возвращён координатору).
- PR не открыт, push запрещён средой. Старая
  `task/S5-1a-b-api` (`c243344`/`b2be3c7`) не удалена.
- API: `POST /seller/orders/:id/ship`, `POST /orders/:id/deliver`,
  `POST /seller/orders/:id/deliver`, `GET .../events` buyer/seller.
- Одна tx: advisory lock `order:{id}` → `FOR UPDATE order` → manual
  delivery status/event + order status/event; replay 200 без события.
- B1 не требует compile-only каркаса B2: ветка компилируется и
  проходит verify без ack/evidence/S3/DTO.
- Evidence: [evidence/](evidence/).

## Что в B2 (следующий PR)

- `POST /orders/:id/acknowledge` + buyer 3 scopes/idempotency.
- `POST /seller/orders/:id/manual-evidence/upload-url`,
  `GET .../manual-evidence` buyer/seller, signed URL TTL, 404 foreign.
- S3 settings/storage/presigner, shared `ManualEvidenceRead` DTO.
- Seller manual deliver evidence/ack + `markManualDelivered` в одной tx
  (`seller_reported→delivered`), `manual_evidence_required`/
  `acknowledgment_required`/`manual_evidence_files_disabled`.
- B6 verification (payments late/replay/new key) и evidence-ссылки.
- База: `task/S5-1a-b1-api` после merge B1; референс —
  `task/S5-1a-b-api` (не мержить как один diff).

## Осталось

- Review B1 не-автора.
- После merge B1: ветка B2 от merge-коммита; затем PR B2.
- D5: ссылки API-тестов в `docs/quality/threat-model.md` (owner QA).
- A7a retention/erasure — owner OPEN; B2 evidence retention.

## Что не делать

- Не добавлять ack/evidence/S3 в B1.
- Не менять UI (C), 11, `openspec/specs/`, state/board/README.
- Не мержить без review не-автора.

## Грабли

- Replay проверяется до вставки события; unique
  `(order_id,to_status)` иначе уронит tx.
- Manual delivery status/event пишет только `shipment.service` в tx
  lifecycle; CDEK не вызывается.
- 401 обязан идти до rate-limit; keyGenerator — `user.id`, без IP.
- `order_items` обязателен для `OrderSummary` (min 1) в фикстурах.

## Проверки

| Команда | Exit | Результат |
|---|---:|---|
| `pnpm verify` (DATABASE_URL_TEST) | 0 | api 431, shared 170, web 287 |
| lifecycle core DB test | 0 | 9 passed |
| `openspec validate 08 --strict` | 0 | valid |
| `pnpm check:i18n` | 0 | baseline 0 |

## Открытые треды

- `#task-S5-1a-b1`: review B1.
- `#spec`: расхождений нет.
- Review: после PR.

## Doc change

- `No doc change: API реализует спеку 08; threat-model API-ссылки — D5.`

## Read-back получателя

«Понял: … Делаю: … Не трогаю: …»
