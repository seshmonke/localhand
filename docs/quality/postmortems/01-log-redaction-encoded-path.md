# Postmortem: encoded-path log redaction bypass

> **Дата:** 02.12.2026 · **Severity:** P1 · **Статус:** fix merged `dccb3ff`,
> не задеплоен · **Owner:** SM/Backend · **Change:**
> `09-orders-pagination`.

## Что произошло

`paymentRequestSerializer` сравнивал сырой `pathname` с точными
маршрутами. Fastify 5 маршрутизирует percent-encoded статический путь в
тот же handler, поэтому `/seller/payments/%63allback?code=…&state=…`
выполнялся, но query не срезался: OAuth `code`/`state` попадали в
access-log. Тот же корень давал полный `cursor` в логе для
`/orders/%6Dine` и `/seller/%6Frders`.

## Влияние

- OAuth `code`/`state` могли попасть в лог-поток при encoded-запросе
  callback. Это секреты одноразового обмена; утечка в логи требует
  ротации/проверки, если логи хранились.
- Cursor списков не является секретом; утечка ограничена
  `createdAt`/`id` собственного заказа и не обходит authz.
- Активная эксплуатация не обнаружена. Живые платёжные ключи и
  прод-деплой — owner-гейт; в тестовом контуре провайдеры выключены.
- Authz, данные заказов, checkout и платежный контракт не затронуты.

## Обнаружение

Security-ревью `S5-2-fixes-api` после обычного code review; synthetic
Fastify-проба без БД/сети. Воспроизведение:
[security-encoded-path.txt](../../../.scrum/sprints/5/tasks/S5-2-fixes-api/evidence/security-encoded-path.txt).

## Root cause

Контроль redaction был привязан к точной строке пути, а routing
нормализует percent-encoding. Тест покрывал только каноническую форму.
Дефект pre-existing; PR `09` расширял тот же serializer на списки и
унаследовал обход.

## Исправление

`normalizePathname()`: безопасный `decodeURIComponent` с fallback на raw
при malformed `%`; сравнение нормализованного пути для callback и двух
списков. Добавлены encoded-тесты callback и списков (200/400/500),
synthetic-проба routing, RED/GREEN. Код —
[`0111268`](../../../.scrum/sprints/5/tasks/S5-2-fixes-api/evidence/security-encoded-path-fix.md).

## Действия

- [ ] Custom logger не должен отключать serializer в production.
      Owner: Backend/Security; срок: 09.12.2026.
- [ ] Нормализация pathname для absolute-form/trailing slash или явное
      принятие 404-случая. Owner: Backend; срок: 09.12.2026.
- [ ] Добавить encoded-path кейс в security-чеклист T1-ревью.
      Owner: SM/QA; срок: 09.12.2026.
- [ ] Rate limit на списках заказов (pre-existing). Owner:
      Backend/Security; срок: 09.12.2026.

## Ссылки

- [Security review](../../../.scrum/reviews/S5-2-fixes-api-security.md)
- [Fix evidence](../../../.scrum/sprints/5/tasks/S5-2-fixes-api/evidence/security-encoded-path-fix.md)
- [P1/P2/P3 backlog](../../tasks/backlog.md)
