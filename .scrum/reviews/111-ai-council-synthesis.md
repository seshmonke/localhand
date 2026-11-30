# Консилиум AI-агента: синтез

> **Context:** `status: superseded` · `updated: 2026-11-30` · `owner: SM` ·
> `sprint: 5` · `task: S5-5` · `change: 10-ai-agent (proposal)` ·
> links: [research](110-ai-agent-research.md) ·
> [PO](111-ai-council-po.md) · [SM](111-ai-council-sm.md) ·
> [Architect](111-ai-council-architect.md) ·
> [Design/Copy](111-ai-council-design-copy.md) ·
> [QA](111-ai-council-qa.md) · [Backend/Frontend](111-ai-council-backend-frontend.md) ·
> [Legal/Support](111-ai-council-legal-support.md)
>
> **Superseded by** ADR [0007-ai-agent](../../docs/stack/adr/0007-ai-agent.md)
> и change [10-ai-agent](../../openspec/changes/10-ai-agent/proposal.md).
> Решения владельца 30.11.2026: S6 — buyer-only, read-only, без draft;
> seller — S7; admin — после RBAC. Memo остаётся историей консилиума.

## Вердикт

Консенсус: **Sprint 6 — buyer-only, read-only, без draft, один агент, 5 tools,
встроенная панель.** Один runtime/gateway и роли-наборы tools — архитектура;
публично в v1 выходит покупатель. Seller — read-only S7, admin — только после
RBAC/owner-admin. Это сужение `product.md` («один чат на три роли») требует
решения владельца.

## Консенсус

| Домен        | Решение                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------- |
| Проблема     | «не подойдёт / не то»: по б/у карточке не понять посадку/состояние, слов для поиска нет                 |
| Scope S6     | buyer: подбор 3–5 карточек, Q&A о вещи, «где заказ»; read-only+draft                                    |
| Write        | только `prepare → diff → confirm`; корзина — `cart_propose` + клик; оплата — переход на заказ           |
| Запрещено    | оплата/возвраты/выплаты, цена/скидки, блокировки, модерация, bulk, admin/seller write                   |
| Архитектура  | один агент в Fastify, router по роли/входу, tool gateway, SSE, PostgreSQL state, провайдер-адаптер      |
| Tools v0     | `catalog_search`, `catalog_get_product`, `catalog_compare`, `orders_list_mine`, `orders_get` (redacted) |
| Факты        | цена/наличие/статус — SQL + `checkedAt` + citations; нет данных — «не указано»                          |
| UX           | панель ≥1024 / шторка <1024; входы в каталоге, карточке, заказе; нет `/chat` и чата на главной          |
| Голос        | факт первым, 1–3 предложения, один шаг, без обещаний; «AI может ошибаться…»                             |
| Безопасность | deny-by-default, authz из сессии, нет outbound, redaction до LLM, audit, лимиты/бюджет                  |
| Eval         | merge — fake replay/authz/grounding/redaction/confirm; nightly — live 40+24, pass^3                     |
| Legal        | DPA Selectel + РФ/no-training/zero-retention; consent/transcript; ответы не оферта; эскалация           |

## Архитектура

- `apps/api/src/agent/`: router, loop (≤6 turns/6 tools/45 s), gateway, llm adapter,
  actions, knowledge, audit.
- `POST /api/agent/runs` → SSE `run/delta/tool/card/action/done/error`; cancel;
  reconnect `Last-Event-ID`; JSON fallback; tool args не стримятся.
- `agent_conversations/messages/runs/events/tool_calls/actions`, TTL 30 дней.
- Промпты и tool-schema версионируются в репозитории; модель/провайдер — конфиг.
- RAG — Postgres FTS по политикам/описаниям с citations; pgvector — P2.

## Метрики и гейты

- **0** ungrounded price/status, authz/PII/canary утечек, citations 100%.
- pass^3: buyer ≥85%, seller/admin ≥80%; judge kappa ≥0.6.
- TTFT <1.5 s, p95 <8 s, ≤3 ₽/turn; бюджет с hard-stop и kill switch.
- Containment ≥50% только вместе с качеством: reopen 7 дней <5%, CSAT, эскалация ≤30%.
- Merge: fake provider replay, authz-матрица, grounding, redaction-property,
  confirmation, contract, snapshot prompt/tool-schema, `AGENT_ENABLED=off`.
- Nightly: live 40+24, injection corpus, judge, latency/cost.

## Legal/Support

- DPA Selectel + письменное подтверждение РФ/no-training/zero-retention;
  без него — только redacted dev-контур.
- Consent на AI-обработку/транскрипт; отказ не блокирует покупку; история
  удаляется по запросу; raw prompts не логируются.
- AI-метка + дисклеймер; цена/наличие/условия — только карточка/оферта.
- Эскалация: деньги/возвраты/споры, ПДн/доступ, угрозы/юрвопросы, требование
  человека, 2 turn без прогресса, нет источника. SLA человека — в правилах.

## Разногласия / открытые вопросы

1. **Scope:** PO — buyer-only; Architect — 12 tools и seller analytics в 10c;
   Backend — 5 tools buyer+seller read-only; SM — один T2 PBI. Нужно решение:
   buyer-only S6 или buyer+seller read-only.
2. **Admin:** RBAC/owner-admin в коде нет; admin-агент нельзя заявлять до
   появления ролей. QA: единственный admin-тест — deny + escalate.
3. **Порог task success:** PO 80%, QA 85% buyer. Предложение: 85% buyer,
   80% seller/admin.
4. **Стоимость:** PO ≤3% AOV / ≤5 ₽ сессия; QA ≤3 ₽/turn. Нужны обе метрики,
   разные единицы.
5. **Live model:** merge — fake; live — nightly/owner-exception до DPA. Нужен
   письменный DPA до любого live-трафика с ПДн.
6. **Первая поверхность:** карточка «Спросить о вещи» (PO/Design) vs каталог
   «Помоги выбрать». Оба входа в S6, приоритет — карточка.

## Решения владельца (30.11.2026)

- **Scope:** buyer-only, read-only, без draft на Sprint 6; seller — read-only S7,
  admin — после RBAC/owner-admin.
- **Live:** dev/eval на redacted fixtures; live-трафик только после
  письменного DPA Selectel (РФ/no-training/zero-retention).
- **Поверхности:** карточка «Спросить о вещи» и каталог «Помоги выбрать» —
  обе равноправно в S6.
- Пороги/бюджет/kill switch: принять предложенные консилиумом (85/80 pass^3,
  containment 50%, 0 фактических ошибок, ≤3 ₽/turn, hard-stop).

## Открытые решения до Planning Sprint 6

1. **Scope lock:** buyer-only read-only+draft (рекомендация консилиума) или
   buyer+seller read-only; admin — позже.
2. **Данные/провайдер:** разрешить dev с redacted fixtures до DPA; live — только
   после письменного подтверждения Selectel (РФ/no-training/zero-retention).
3. **Бюджет/kill switch:** месячный лимит токенов, hard-stop, кто выключает.
4. **Пороги пилота:** 85/80 pass^3, containment 50%, 0 фактических ошибок;
   kill switch после N сессий.
5. **Первая поверхность:** карточка товара (рекомендация) или каталог.

## Что дальше

- После решений: ADR `0007-ai-agent`, OpenSpec `10-ai-agent` (10a gateway,
  10b buyer read-only, 10c seller/admin), threat model, eval plan.
- Sprint 5: S5-5 закрывается этими артефактами; прод-код — Sprint 6.
- Sprint 5 code-трек: `08-order-lifecycle`, `09-orders-pagination` — стартуют
  параллельно (OpenSpec + T2 threat model).
