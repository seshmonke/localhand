# Tasks: order lifecycle

Tier T2. TDD RED→GREEN→REFACTOR для каждого AC. Реализация — отдельным
worker-PR после review этой спеки; в spec-PR ни один код-чекбокс не
закрыт. Порядок: A schema/contracts/events → B API → C UI → D tests/e2e.

## 0. До кода

- [x] 0.1 Threat model lifecycle в `docs/quality/threat-model.md`:
      IDOR, replay, status confusion, premature delivery, payment/delivery
      race, audit/PII.
- [x] 0.2 Contract/property-план: enum/timestamps/event DTO, монотонность,
      replay, unique event, DB-инварианты.
- [x] 0.3 SLO/логи: p95 < 500 ms, error < 1 %, availability 99,5 %;
      события в БД, логи без PII/трека/тела.
- [x] 0.4 TDD-трассировка AC→RED-тест: state/API/DB/UI/e2e перечислены в
      D1–D5.
- [x] 0.5 Owner decision 30.11.2026: cancel/refund — отдельный change
      (не в #112); 08 ссылается на него, не раздувается. Buyer confirm
      — только после CDEK `DELIVERED`; manual завершает продавец.
- [x] 0.6 Owner decision manual delivery (research 114): seller-managed
      принят с условиями — seller сторона/организатор, платформа не
      перевозчик/не сторона, деньги напрямую, terms не ниже закона,
      acknowledgments, track+evidence, dispute; delivered **сразу после
      evidence**, без 24h hold; buyer confirm недоступен; не blanket
      disclaimer.

## A. Schema/contracts/events (PR A)

- [x] A1 RED: contract/state-тесты падают на `shipped`/`delivered`,
      `shippedAt`/`deliveredAt`, событии и допустимых переходах.
- [x] A2 Миграция `0007`: `order_status += shipped|delivered`;
      `delivery_status += seller_reported`;
      `orders.shipped_at/delivered_at`; checks статус↔время и
      `shipped_at <= delivered_at`
      **через `status::text`**; enum `order_actor_role`/`manual_evidence_type`;
      `order_status_events`, `order_manual_evidence` (private storage/
      sha256/retention), `order_terms_acknowledgments` (version/hash/
      scope, без PII); unique/indexes.
- [x] A2a Migration test PG18/Drizzle: существующие заказы + все
      pending-миграции в одной транзакции; `ALTER TYPE ADD VALUE` +
      checks не дают `unsafe use of new value`; новые значения не
      используются в `INSERT/UPDATE/DEFAULT` этой миграции.
- [x] A2b Evidence files gate: `MANUAL_EVIDENCE_FILES_ENABLED=false`
      default, track/handover не зависят от files gate, требования
      manual deliver не меняются; receipt/photo 409; when enabled —
      AV/quarantine scan, infected delete/manual_review; новый file
      preview URL только для clean, scoped метаданные отдельно;
      tests/config.
      [S5-1a-a2b report](../../../../.scrum/sprints/5/tasks/S5-1a-a2b/report.md);
      infected delete/pending/clean + `A2B-FILES-*`; внешний AV/live S3 —
      owner/DevSecOps debt до включения флага; PR #171.
- [x] A3 Shared contracts: `ORDER_STATUSES`, `PAID_ORDER_STATUSES`,
      `isPaidOrderStatus`, `OrderSummary.shippedAt/deliveredAt`,
      `OrderStatusEvent`, `OrderStatusEventsResponse`,
      `DeliveryStatusSchema += seller_reported`,
      `DeliverySnapshot.status`, `OrderSummary.delivery`, UI label,
      contract-test; `ManualEvidence`
      (`type/ref/sha256/storageKey?`), `TermsAcknowledgment`
      (party/scope/version/hash/timestamp), upload-url/response DTO;
      errors `manual_evidence_required/invalid`,
      `acknowledgment_required`, `evidence_not_found`; обновить
      комментарий «`paid` терминален» (теперь терминален только для
      платежей), exhaustive `Record<OrderStatus,...>` и contract-тесты.
- [x] A4 Pure state machine: `canTransition`/`assertTransition`, guards
      ship (track/delivery), buyer/seller deliver; unit/property-тесты
      без БД.
- [x] A5 Audit helper: событие в той же транзакции с `RETURNING id`;
      unique conflict после rollback/reset — abort transaction, не
      `ON CONFLICT DO NOTHING`; DB-инвариант «не более одного события
      на целевой статус».
- [x] A6 Аудит всех `status === "paid"`: payments create/retry/
      manual_review, delivery UI/read fallbacks, web payment fallback;
      заменить на `isPaidOrderStatus`; MODIFIED delta `payments` и
      тесты «новый платёж на shipped/delivered → 409
      `order_already_paid`», поздний вебхук не меняет lifecycle.
- [x] A7 Down SQL и runbook:
      `docs/stack/runbooks/order-lifecycle-rollback.md`; до первых
      переходов revert; после — export events, reset
      `shipped/delivered` → `paid`, обнуление timestamp, **удаление
      lifecycle-событий этих заказов, evidence/ack metadata, S3
      objects после export), только ops/owner; enum-значения не
      удаляются. Тест reset→re-ship: ровно одно новое событие; без
      cleanup — abort/409, не silent; orphan S3/evidence test.
      [S5-1a-a7 report](../../../../.scrum/sprints/5/tasks/S5-1a-a7/report.md);
      [runbook](../../../../docs/stack/runbooks/order-lifecycle-rollback.md);
      без cleanup — 409 `invalid_order_transition`; PR #165.
- [x] A7a Retention/erasure/audit FK policy: срок audit/orders —
      owner/legal; erasure PII не удаляет audit; `actor_user_id`
      restrict, no cascade; runbook/ADR.
      Решение владельца 18.12.2026: audit/evidence/ack не удаляются,
      PII анонимизируется, FK `order_id` → `RESTRICT` (миграция 0008);
      срок бессрочно в MVP до подтверждения юриста перед live/public.
      [S5-1a-a7a report](../../../../.scrum/sprints/5/tasks/S5-1a-a7a/report.md);
      [ADR 0008](../../../../docs/stack/adr/0008-order-lifecycle.md); PR #164.
- [x] A8 `pnpm verify`; PR A evidence; размер code+tests ≤ 1200
      (1000±200) или split.

## B. API (PR B)

- [x] B1 RED: API/DB-тесты падают на ship/deliver/events, authz,
      replay, 409/429/no-store.
- [x] B2 `POST /seller/orders/:id/ship` body `{trackNumber}`: scoped
      authz → advisory lock `order:{id}` → `FOR UPDATE` → manual:
      existing `provider=manual`+`track_number`, body match/409 no
      delivery/400 `track_mismatch`; CDEK: body → 400, `in_transit`/
      `delivered` only, `created` → 409; legacy manual PATCH first;
      conditional update/event; replay 200.
- [x] B2a Manual ship transaction: order-lock → `FOR UPDATE` order/
      delivery → matching `{trackNumber}` 200 (`seller_reported`);
      delivery `manual→seller_reported` + `delivery_events` + order
      ship/event в одной транзакции; delivery service owner; CDEK не
      вызывается; body не authoritative, track не меняется.
- [x] B3 `POST /orders/:id/deliver` (buyer) и
      `POST /seller/orders/:id/deliver` (seller): buyer — только
      delivery с трекингом `delivered`, иначе `delivery_not_delivered`/
      `buyer_confirm_unavailable`; seller — delivered/manual с
      `evidenceType/ref/sha256/sellerAck/terms/hash`; buyer ack
      обязателен; без evidence/ack 409; 409-коды; replay 200.
- [x] B3a Manual deliver: order-lock → evidence/ack → seller_reported→
      delivered + `delivery_events` + order deliver/event в одной
      транзакции; delivery service owner; CDEK не вызывается; без
      evidence/ack 409.
- [x] B4 `GET /orders/:id/events` и `GET /seller/orders/:id/events`:
      scoped authz, ascending, max 50, только
      `fromStatus/toStatus/actorRole/occurredAt`.
- [x] B4a `POST /orders/:id/acknowledge` buyer: 3 required scopes
      (`platform_role|seller_terms|pii_transfer`), `return_policy`
      optional; `POST /seller/orders/:id/manual-evidence/upload-url`;
      `GET .../manual-evidence` buyer/own seller; private S3 signed URL
      TTL, 404 foreign, no storage_key/hash/actor in DTO; retention/PII
      tests. Buyer policy/replay/legacy/rotation —
      [S5-1a-task2/16](../../../../.scrum/sprints/5/tasks/S5-1a-task2/evidence/16-summary.md);
      upload/read — B2 (#122).
- [x] B4b `seller_reported`: manual ship без evidence → delivery
      `seller_reported`; delivered только после evidence+ack; paid
      auto-deliver → 409 `order_not_shipped`; 429 не меняет state (UI
      hint/refetch).
- [x] B5 Общий error handler lifecycle: 400/401/404/409/429,
      `no-store`, body limit, rate limit ship/deliver/upload 30, buyer
      ack 10, evidence/history 60; custom hook после JWT-проверки,
      keyGenerator `sub`
      (`user.id`), **не** IP fallback; 401 до rate-limit; тест
      no-cookie→401 vs valid-user→429; логи без PII/трека/тела; strict
      empty body.
- [x] B5a RED: parseEnv (unset/empty/false/true/invalid) и отдельные
      чистые off-тесты buyer/seller продолжений без старого маршрута;
      SHA, команды, assertion и exit — evidence S5-c-b2b-api.
      CFG-EMPTY: [RED `91f0321`](../../../../.scrum/sprints/5/tasks/S5-c-b2b-api/evidence/01-config-empty-red.txt);
      config [GREEN `6a0f553`](../../../../.scrum/sprints/5/tasks/S5-c-b2b-api/evidence/01-config-green-sm.txt);
      policy [RED `aee9955`](../../../../.scrum/sprints/5/tasks/S5-c-b2b-api/evidence/02-policy-red.txt) /
      [GREEN `3ca5177`](../../../../.scrum/sprints/5/tasks/S5-c-b2b-api/evidence/02-policy-green-sm.txt);
      wire [RED `cc56579`](../../../../.scrum/sprints/5/tasks/S5-c-b2b-api/evidence/03-wire-red.txt).
- [x] B5b Серверный default deny в двух точках после scope, с исходными
      lock/replay и отдельным files gate; shared код, 409 и no-store.
      Кандидат `9edfa1a`: [verify `c92206f`](../../../../.scrum/sprints/5/tasks/S5-c-b2b-api/evidence/06-final-verify.txt),
      [P3](../../../../.scrum/sprints/5/tasks/S5-c-b2b-api/evidence/05-p3-hardening.txt).
- [x] B5c GREEN и controls: provider contract, property нового guard,
      приоритеты, scope/lock, полные снимки, СДЭК/ship/read/history,
      replay и матрица files; связать assertions с L4/L4c/L8 и
      [evidence S5-c-b2b-api](../../../../.scrum/sprints/5/tasks/S5-c-b2b-api/evidence/spec-r3.md).
      MG-SELLER-SCOPE-LOST закрыт детерминированным тестом в D2:
      [b5c-controls](../../../../.scrum/sprints/5/tasks/S5-1a-b5c-d2/evidence/b5c-controls.md);
      [report](../../../../.scrum/sprints/5/tasks/S5-1a-b5c-d2/report.md); PR #166.
- [x] B6 Payment integration: поздний/повторный вебхук не меняет
      `shipped/delivered`; canceled не возвращает в `new`; новый ключ
      на shipped/delivered — 409; reconcile/manual_review не трогают
      lifecycle.
      [S5-1a-b6 report](../../../../.scrum/sprints/5/tasks/S5-1a-b6/report.md);
      RED-мутации и полный снимок таблиц — в evidence задачи; PR #159.
- [x] B7 `pnpm verify`; PR B evidence; review не-автора.

## C. UI (PR C)

- [x] C1 RED: web-тесты падают на статусы, actions, историю, 409
      refetch, отсутствие pay-кнопки после оплаты.
      [S5-1a-c1 report](../../../../.scrum/sprints/5/tasks/S5-1a-c1/report.md);
      [C1 audit](../../../../.scrum/sprints/5/tasks/S5-1a-c1/evidence/c1-audit.md);
      9 negative controls + 239 web tests; PR #169.
- [x] C2 Ключи `order.status.shipped/delivered` и
      `order.lifecycle.*`; Copywriter review не-автора, `slop-check`,
      `motif-check`; черновые строки из design.
      [S5-c-a report](../../../../.scrum/sprints/5/tasks/S5-c-a/report.md);
      [S5-c-b1 report](../../../../.scrum/sprints/5/tasks/S5-c-b1/report.md);
      copy reviews [133](../../../../.scrum/reviews/133-c1-copy.md),
      [135](../../../../.scrum/reviews/135-c2a-copy.md),
      [137](../../../../.scrum/reviews/137-c2b-copy.md); PR #123/#124/#167.
- [x] C3 Buyer `/orders/:id`: badge заказа для shipped/delivered,
      трек, «Подтвердить получение» только при carrier delivered и не
      manual; manual — hint «подтверждает продавец», «Доставка
      продавцом», safe wording, buyer acknowledgment (3 чекбокса,
      version/hash/timestamp через `POST /orders/:id/acknowledge`),
      evidence read/signed URL; история `<ol>/<time>`, 401/404/409/429/
      loading/error, `aria-live`.
      [S5-c-a report](../../../../.scrum/sprints/5/tasks/S5-c-a/report.md);
      [S5-c-b1 report](../../../../.scrum/sprints/5/tasks/S5-c-b1/report.md);
      [S5-1a-c2b report](../../../../.scrum/sprints/5/tasks/S5-1a-c2b/report.md);
      [C6 audit](../../../../.scrum/sprints/5/tasks/S5-1a-c6-c7/evidence/c6-audit.md);
      PR #123/#124/#135/#137/#172.
- [x] C4 Seller `/admin/orders/:id`: «Отметить отправленным»
      (`aria-disabled` + `aria-describedby` hint без трека), «Отметить
      доставленным» (то же до carrier delivered; manual — track+
      evidence upload/ref/hash; без evidence 409), seller acknowledgment
      (данные, срок, памятка, ПДн, ЗоЗПП) и terms version/hash, история,
      read-only delivery после shipped; `seller_reported` label.
      Owner-approved ack 18.12.2026; `SELLER_ACK_POLICY` version
      `2026-12-18-seller-ack`; [S5-1a-c4 report](../../../../.scrum/sprints/5/tasks/S5-1a-c4/report.md);
      [C4 audit](../../../../.scrum/sprints/5/tasks/S5-1a-c4/evidence/c4-audit.md);
      copy review APPROVE; PR #167.
- [x] C5 `/orders`, `/admin/orders` и payment/delivery cards: статусы
      shipped/delivered, fallback «Оплачен» для paid-or-later, кнопка
      оплаты только `new`; delivery card видна для
      paid/shipped/delivered; `seller_reported`/429 hint+refetch;
      files gate false — UI/оферта не обещают receipt/photo.
      [S5-1a-c5 report](../../../../.scrum/sprints/5/tasks/S5-1a-c5/report.md);
      аудит существующих тестов — [audit-c5](../../../../.scrum/sprints/5/tasks/S5-1a-c5/evidence/audit-c5.md); PR #162.
- [x] C6 A11y/typography: keyboard, focus, labels, contrast,
      `aria-disabled`/`aria-describedby` у недоступных действий, `<ol>`/
      `<time>` в истории, axe 320/1440 light/dark; display-
      типографика H2/CTA по `docs/design/typography.md`.
      [S5-1a-c6-c7 report](../../../../.scrum/sprints/5/tasks/S5-1a-c6-c7/report.md);
      [C6 audit](../../../../.scrum/sprints/5/tasks/S5-1a-c6-c7/evidence/c6-audit.md);
      40 axe scans 0 violations; order detail typography 60/60; PR #172.
- [x] C7 `pnpm verify`; PR C evidence; preview smoke.
      Locаль/preview smoke `127.0.0.1:4173` ([c7-preview-smoke](../../../../.scrum/sprints/5/tasks/S5-1a-c6-c7/evidence/c7-preview-smoke.md));
      verify exit 0 (web 433/API 549/shared 219/strict 12); PR #172.

## D. Tests/e2e (PR D)

- [x] D1 Property/invariant: статус только вперёд; ≤ 1 события на
      целевой статус; replay не меняет timestamp; `delivered` не
      откатывается; `shipped_at <= delivered_at`; lifecycle не меняет
      `payments`/`total`/`delivery`; reset→re-ship создаёт ровно одно
      новое событие; self-purchase/authz; evidence unique/hash/retention;
      ack unique/version; seller_reported не delivered.
      [S5-1a-d1-d3 report](../../../../.scrum/sprints/5/tasks/S5-1a-d1-d3/report.md);
      [audit](../../../../.scrum/sprints/5/tasks/S5-1a-d1-d3/evidence/d1-d3-audit.md);
      PR #168.
- [x] D2 DB-concurrency/authz: два ship; buyer+seller deliver; ship vs
      deliver; payment webhook vs ship/deliver; lock не даёт deadlock;
      payment webhook не меняет delivery/evidence; CDEK mock не
      вызывается; foreign 404.
      [S5-1a-b5c-d2 report](../../../../.scrum/sprints/5/tasks/S5-1a-b5c-d2/report.md);
      scope-lost через `pg_locks`/`waitFor`, concurrency pairs,
      webhook race; PR #166.
- [x] D3 API/DB e2e: checkout → pay → ship (CDEK/manual) → buyer
      confirm только после CDEK delivered; manual deliver продавцом с
      evidence/ack; seller_reported без evidence; seller deliver после
      CDEK delivered; legacy paid + manual track; paid auto-deliver 409;
      replay/409; authz 404; evidence storage/access;
      `manual→seller_reported→delivered`/delivery_events; manual
      match/no delivery 409/mismatch 400; CDEK body 400; legacy PATCH;
      no CDEK; payment webhook no delivery; abuse manual-трека.
      [S5-1a-d1-d3 report](../../../../.scrum/sprints/5/tasks/S5-1a-d1-d3/report.md);
      carrier confirm e2e, legacy/abuse manual track; PR #168.
- [x] D4 Browser e2e: seller ship, buyer confirm только после CDEK
      delivered, manual seller confirm с evidence/ack, seller_reported,
      history semantics, 409/429 refetch, 404/401, disabled actions a11y,
      axe 320/1440 light/dark; preview LCP < 2500 ms.
      [S5-1a-d4b report](../../../../.scrum/sprints/5/tasks/S5-1a-d4b/report.md);
      residual route-stub спек: carrier confirm, in_transit, buyer/seller
      404, DOM history, evidence retry; preview LCP — D4-срез; PR #173.
- [x] D5 Проверки threat model: IDOR, replay, status confusion,
      manual evidence/ack abuse/storage access (L4), buyer confirm guard
      (L4b), payment/delivery race, log redaction, `no-store`, rate
      limit; legal backlog — решение владельца 18.12.2026 (owner-approved
      тексты/политики; формальный legal review — backlog/isolated session);
      ссылки на тесты в threat model.
      [S5-1a-d5 report](../../../../.scrum/sprints/5/tasks/S5-1a-d5/report.md);
      [audit](../../../../.scrum/sprints/5/tasks/S5-1a-d5/evidence/d5-audit.md);
      legal review вынесен в backlog/изолированную сессию (owner 18.12.2026);
      PR #170.
- [x] D6 ADR 0008 `order-lifecycle` (0007 занят AI) + manual delivery
      role/terms/evidence/acknowledgment/storage-retention; runbook
      rollback, docs; OpenSpec `verify-change` + archive +
      `validate --all --strict`.
      [S5-1a-d6-d7 report](../../../../.scrum/sprints/5/tasks/S5-1a-d6-d7/report.md);
      [verify-change](../../../../.scrum/sprints/5/tasks/S5-1a-d6-d7/evidence/verify-change.md)
      (100/100 записей: 99 автотестов + 1 out-of-scope Dispute);
      [archive log](../../../../.scrum/sprints/5/tasks/S5-1a-d6-d7/evidence/archive-08.txt),
      [archive verify](../../../../.scrum/sprints/5/tasks/S5-1a-d6-d7/evidence/archive-verify.txt);
      archive — этот PR; `validate --all --strict` exit 0.
- [x] D7 Preview smoke; после merge — повторный `pnpm verify`; manual
      delivery decision resolved (delivered сразу после evidence, без
      24h hold); cancel/refund — отдельный change; не мержить без
      review не-автора.
      [D7 preview smoke](../../../../.scrum/sprints/5/tasks/S5-1a-d6-d7/evidence/d7-preview-smoke.md)
      (local built preview, LCP 632/856/1008/748 ms);
      [post-merge verify](../../../../.scrum/sprints/5/tasks/S5-1a-d6-d7/evidence/post-merge-verify-d2582c4.txt);
      все PR — review не-автора.
