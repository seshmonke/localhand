# Runbook: ручное подтверждение доставки (08 lifecycle)

Статус: owner/DevSecOps. Серверный gate `MANUAL_DELIVERY_API_ENABLED`
управляет buyer acknowledgment и новым seller manual deliver. По
умолчанию выключен: оба действия отвечают `409 manual_delivery_disabled`.
Ручной трек и ship этим флагом не управляются. Включение не закрывает
legal review evidence/terms (OPEN), не заменяет files gate и не делает
draft-политики офертой.

Связанные документы: `docs/stack/runbooks/delivery-manual-track.md`,
`docs/stack/runbooks/manual-evidence-storage.md`,
`docs/quality/threat-model.md` (L4/L4c/L8),
`openspec/changes/archive/2026-12-18-08-order-lifecycle/design.md` (Rollback).

## Что закрывает флаг

| Действие                                                                       | `false` (default)                                                                                          | `true`                                        |
| ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| Buyer `POST /orders/:id/acknowledge`                                           | `409 manual_delivery_disabled` после scoped `404`, до чтения ack и order-lock                              | Штатная запись ack (version/hash, idempotent) |
| Seller `POST /seller/orders/:id/deliver` для manual `seller_reported` с треком | `409 manual_delivery_disabled` под order-lock, после scope/state/track, до evidence/ack/storage            | Штатные evidence/ack и `shipped→delivered`    |
| Seller manual ship (`/seller/orders/:id/ship`)                                 | Без изменений                                                                                              | Без изменений                                 |
| CDEK ship, carrier confirm, read/history                                       | Без изменений                                                                                              | Без изменений                                 |
| Deliver уже `delivered`                                                        | `200` no-op                                                                                                | `200` no-op                                   |

`files gate` (`MANUAL_EVIDENCE_FILES_ENABLED`) управляет receipt/photo
evidence: upload/preview и receipt/photo внутри manual deliver. Он
действует отдельно и не отменяет manual gate: при manual off seller
deliver отвечает `409 manual_delivery_disabled`, при files off
receipt/photo в manual deliver отклоняются
`409 manual_evidence_files_disabled`; buyer ack от files gate не
зависит. `track`/`handover_code` не требуют S3 и не обходят manual
gate. Детали bucket/AV — `manual-evidence-storage.md`.

## Политики версий и повтор

Сервер знает ровно одну текущую draft-пару на роль:
`BUYER_TERMS_POLICY` для buyer ack и `SELLER_ACK_POLICY` для seller
deliver. Обе пары — draft, не оферта; legal review и финальные байты
документов OPEN. Seller-пара — синтетический placeholder (нулевой hash,
не digest документа) и не должна выдаваться за условия.

- Buyer ack: `termsVersion`/`termsHash` должны точно совпасть с
  `BUYER_TERMS_POLICY`. Иначе `409 acknowledgment_required` без записи.
- Точный повтор того же actor/scope/version/hash/`returnPolicyVersion`
  (отсутствие поля = `null`) → `200` с исходным `acknowledgedAt`; новой
  строки и изменения времени нет.
- Та же версия, но другой сохранённый hash/`returnPolicyVersion` или
  другой actor — `409 acknowledgment_required`; существующая строка не
  меняется, ложного `200` нет.
- Новая версия политики пишет новую строку; старые строки не
  перезаписываются. Backfill и копирование старого согласия запрещены:
  после ротации нужно явное re-ack; `return_policy` остаётся optional.
- Seller deliver: после `shipped`/`seller_reported`/трека и evidence
  `termsVersion`/`termsHash` должны точно совпасть с
  `SELLER_ACK_POLICY`, а buyer ack должен существовать на текущую
  `BUYER_TERMS_POLICY` для `platform_role|seller_terms|pii_transfer`.
  Иначе `409 acknowledgment_required`; evidence/ack/storage не
  записываются.
- Уже `delivered` — `200` no-op до проверок policy/evidence.
- При выключенном gate оба действия по-прежнему получают
  `409 manual_delivery_disabled` до policy; запись не выполняется.
- Лог отказа остаётся структурным (`code`, `actor_role`, `order_id`,
  `from_status/to_status`); version/hash, PII, трек и подписанные URL
  не логируются. Отдельного SLO-сигнала нет: используются прежние
  p95/error/availability и этот warn.

## Значения и старт

- unset, `""`, точная `"false"` → boolean `false`; точная `"true"` →
  `true`.
- Любое другое непустое значение (`yes`, `1`, `TRUE`) — ошибка
  конфигурации, API не стартует. Регистр и пробелы не «исправляются».
- Флаг читается при старте процесса. При нескольких API-инстансах
  задать одно значение на всех и перезапустить все; иначе часть
  трафика останется в другом режиме.
- Флаг не задаётся телом запроса, UI или состоянием заказа.

## Включение

1. Решение owner/DevSecOps; legal review evidence/terms остаётся OPEN
   и этим runbook не закрывается. Убедиться, что `BUYER_TERMS_POLICY` и
   `SELLER_ACK_POLICY` — согласованные draft-пары; при их смене нужна
   новая версия и явное re-ack, старые строки не переписываются.
2. Задать `MANUAL_DELIVERY_API_ENABLED=true` в окружении API, не в
   репозитории.
3. Согласовать web-флаг `VITE_MANUAL_DELIVERY_ACK_ENABLED=true`
   (build-time, `apps/web/src/lib/features.ts`) с серверным. При
   server=true и web=false buyer ack UI скрыт; seller manual deliver UI
   в текущей web-сборке на main нет (будущий #128), поэтому из
   продукта он недоступен. UI и сервер включать согласованно;
   UI-флаги остаются owner-gated.
4. Если нужны receipt/photo: отдельно `MANUAL_EVIDENCE_FILES_ENABLED=true`
   и private-dedicated S3; без полного S3 API не стартует
   (`private_dedicated_s3_required`). Для track/handover files не нужен.
5. Перезапустить API и проверить старт/`409`-путь на staging или
   тестовой БД. Runtime-проверка на проде — только по инцидентной
   процедуре.
6. Наблюдать структурный `warn`: `code=manual_delivery_disabled`,
   `actor_role`, `order_id`; для seller также `from_status/to_status`.
   Без тела, PII, трека, ключей и подписанных URL. Это сигнал отказа,
   не новый SLO; p95/error/availability остаются прежними.

## Выключение

1. Задать `MANUAL_DELIVERY_API_ENABLED=false` (или убрать переменную)
   и перезапустить все API-инстансы.
2. Buyer ack и новый seller manual deliver снова отвечают `409`;
   manual ship, СДЭК, read/history и replay не меняются.
3. Выключение **не откатывает факты**: уже записанные ack (включая
   version/hash/`returnPolicyVersion`), evidence, события,
   `shipped`/`delivered` и их времена остаются; существующие подписанные
   URL не отзываются, S3-объекты не удаляются. Отдельного «сброса» нет;
   ротация политики не переписывает старые строки.
4. Если manual-заказ уже `shipped` и не подтверждён, при off он
   останется `shipped`; включение вернёт возможность завершить deliver.

## Откат и границы

- Откат поведения — только выключение флага на сборке с серверным
  gate.
- Сборка или бинарь без gate не является допустимым fallback: такой
  откат снова разрешит manual ack/deliver без проверки. Не деплоить
  SHA без эквивалентного gate как «откат».
- Полный откат lifecycle-схемы — отдельная ops-процедура с backup и
  подтверждением владельца; данный флаг её не запускает. См. design 08,
  раздел Rollback.

## Эскалация

- Массовые `409 manual_delivery_disabled` после включения — проверить
  значение флага и перезапуск всех инстансов; не обходить API.
- Подозрение на подделку evidence/terms — owner S3-2 и security;
  ручной разбор, не править БД напрямую.
- Утечка PII/трека/подписанного URL — `#incident`, остановить трафик,
  разбор по threat model.
