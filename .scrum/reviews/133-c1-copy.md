# 133 — Copy review: S5-1a C1 seller CDEK deliver

> **VERDICT: APPROVE** · 2026-12-01 · Copywriter (не автор) · P1 0 · P2 0 · P3 3 · head `67021b3` · surface `/admin/orders/:id` → «Завершение доставки», order `shipped` · 9 new keys · legal OPEN: draft, не оферта.
- P3.1 `admin.deliver.error.orderNotShipped`: «Сначала отметьте заказ отправленным.» → «Заказ ещё не отправлен. Отметить его доставленным можно после отправки.» — состояние + действие, как `admin.ship.error.notPaid`.
- P3.2 `admin.deliver.error.shipmentRequired`: «Данные доставки не найдены. Обновите страницу.» → «Данные доставки изменились. Обновите страницу.» — `shipment_required` покрывает и canceled/failed, где «не найдены» неверно.
- P3.3 `admin.deliver.error.notDelivered`: «СДЭК ещё не сообщил о доставке. Повторите, когда СДЭК обновит статус.» → «…Повторите, когда статус обновится.» — один «СДЭК» на сообщение, ритм.
- CTA «Отметить доставленным» — глагол + результат, ≤4 слов, зеркалит одобренный `admin.ship.action`; success — `admin.ship.success`; глоссарий заказ/доставка/СДЭК/статус; ложных обещаний нет.
- Проверки: `slop-check.sh` по значениям — exit 0; `motif-check.sh` по значениям против `docs/design` — exit 0 (REPEAT на ключах не в счёт). APPROVE: P3 — follow-up, merge не блокируют.
