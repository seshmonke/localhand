# Review — S5-2-fixes-api (server)

> Change `09-orders-pagination` · Tier T1 · base `0c1b691` · code
> `0cfdec4` · docs/evidence `127b2e8` · 02.12.2026 · reviewer not
> author (general reader; `scrum-reviewer` unavailable by provider
> limit, substitution recorded as incident).

**Вердикт: APPROVE** для code PR. SPEC PASS, D PASS. Full suite не
перезапускался; `orchestrator-verify.txt` — exit 0 (API 488, web 388,
shared 186, strict 12/12). Размер 328/41, scope чистый.

> **Обновление 02.12.2026:** security-ревью нашло P1/P2 обхода redaction
> percent-encoded путём; fix `0111268` и повторное security-ревью —
> **APPROVE**. Итоговый вердикт code PR — **APPROVE** для `2013eff`;
> P3 — в бэклоге. См. [security-ревью](S5-2-fixes-api-security.md).

## Проверено

- B10: реальный pino access output обеих коллекций на успехе/ошибке без
  cursor; route/status/duration сохранены; payment callback не изменён;
  business-log — `limit/total/hasCursor`.
- B4/B9: пустая страница не вызывает loaders; на 50 заказах `limit=1` и
  `limit=50` — фиксированный SQL списка, session/auth отдельно; связи
  только по id страницы.
- B8/D1/D2: tie ровно на границе страниц buyer/seller; 1→2→1 без cursor;
  без дублей/пропусков; scoped `total`.
- `no-store` на 200/400/401; B1 400/401 сохранён.
- Нет изменений контракта, authz-порядка, checkout/detail/payments, web,
  миграций, CI, зависимостей и `openspec/specs/`.

## P3 (не блокируют merge, owner/срок)

1. `orders.logs.test.ts` проверяет route/status/duration по всему потоку,
   а не по строке конкретного маршрута. Owner Backend, до 09.12.2026.
2. B4 проверяется spy по `orderRelationsLoader`; прямой вызов локального
   loader обойдёт spy. Риск регрессии теста, не продукта. Owner Backend,
   до 09.12.2026.
3. B9 больше не считает SQL на cursor-странице; путь покрыт B8. Owner QA,
   до 09.12.2026.
4. Redaction привязан к точному `pathname`; trailing slash/proxy-префикс
   даст 404 и может залогировать query. Cursor не секрет; низкий риск.
   Owner Backend/Security, до 09.12.2026.

## Security-ревью

Ожидается отдельный read-only security-ревью; его вердикт добавляется
сюда до merge.
