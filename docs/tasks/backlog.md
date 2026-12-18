# Бэклог

Весь пул задач без привязки ко времени. Порядок — приоритет.

Формат строки:

```
- [ ] P1. Короткий глагол: что сделать. Критерий: как проверить.
      Источник: откуда взялось. Спринт: —.
```

Метки:
- **P0** — блокирует главный сценарий, угрожает данным или безопасности.
- **P1** — частый сценарий или заметная масса без пользы.
- **P2** — остальное.

## P0

- [x] Реализовать walking skeleton `01-walking-skeleton`: каталог,
  магазин, товар из PostgreSQL через API. Критерий: preview показывает
  ≥3 товара, `/health` 200, `pnpm verify` зелёный. Источник: Init 0.4.
  Спринт: —. Сделано 27.11.2026: PR #4, change заархивирован, 4 товара,
  preview + `/api` proxy, 404.
- [x] Создать GitHub-репозиторий, protected `main`, required checks,
  review-gate. Критерий: прямой push в `main` невозможен, PR требует
  не-автора. Источник: Init 0.3. Спринт: —. Сделано 27.11.2026:
  `seshmonke/localhand`, public, `verify` + `review-gate`, label
  `reviewed`, secret scanning/push protection.
- [ ] Закрыть [юрпакет для MVP](../legal/package.md): чистовики трёх
  публичных оферт, матрица онлайн-акцепта и отдельный пакет ПДн.
  Критерий для разработки: версии и правила согласованы (решение
  владельца 18.12.2026: текущие тексты/политики/матрица owner-approved;
  формальный legal review — backlog/изолированная сессия до live/public;
  подтверждение юриста не заявляется). Критерий для выпуска: приложение
  показывает применимую редакцию до акцепта и выдаёт неизменяемую копию
  после него; утверждённые документы опубликованы и необходимые
  уведомления поданы при отдельном допуске.
  Owner: owner/legal; срок: до публичного запуска; спринт: —.
  Источник: решение владельца 03.12.2026, 18.12.2026.
- [ ] Подтвердить live-контур допустимой авторизации: телефон + OTP,
  dev и SMS.ru уже в коде по [ADR 0002](../stack/adr/0002-phone-auth.md).
  Критерий: согласование способа входа и договора, разрешённая проверка
  отправки OTP; иностранных способов входа нет. Другие российские
  провайдеры — отдельное решение. Источник: `docs/legal/context.md`.
  Решение владельца 18.12.2026: на MVP только телефон + OTP (SMS.ru);
  Яндекс ID не внедряем. На Katniss `SMSRU_API_ID=disabled`, OTP-вход
  выключен до реального ключа.
- [ ] P1. **MVP-ACCOUNT.** Сделать два кабинета на одной учётной записи
  и раздельные точки входа по [ADR 0002](../stack/adr/0002-phone-auth.md):
  покупательский `localhand.store/account` (заказы, профиль, выход) и
  продавецкий `seller.localhand.store` (магазин, товары, заказы,
  доставка, ЮKassa). Добавить публичную страницу
  `localhand.store/sellers` и пункт «Продавцам» в шапке и подвале;
  основная шапка и «Войти» ведут в кабинет покупателя. Переключателя
  ролей в шапке нет; связь кабинетов — только ссылками. `/admin`
  оставить для админки платформы; `localhand.store/seller` после
  включения редиректит на поддомен. Настроить поддомен: DNS A-запись
  `seller` → `136.234.89.53`, сайт в Caddy с TLS и прокси `/api/*` на
  `api` на обоих хостах, общую cookie `lh_session` с
  `Domain=.localhand.store` в production, `SELLER_ORIGIN` для точного
  CORS и будущих seller OAuth/callback. Вход по OTP один, после входа
  перенаправлять по точке входа: покупатель — в `/account`, продавец —
  в `seller.localhand.store/shop` или создание магазина. Критерий: один
  пользователь может покупать и иметь магазин без второго номера; чужой
  кабинет и заказы недоступны; покупатель без магазина не видит
  продавецких действий; `https://seller.localhand.store/` и
  `/api/health` на поддомене отвечают 200, сертификат валиден; общий
  вход и выход работают на обоих хостах; старые `/orders` открываются
  внутри кабинета покупателя, а `/seller` ведёт на поддомен; мобильное
  меню и шапка дают понятную отдельную точку входа «Продавцам»; тексты
  проходят Copywriter review. OpenSpec change:
  `12-buyer-seller-accounts` (планирование готово). Источник: решение
  владельца 18.12.2026. Спринт: 6 (план; сначала закрывается Sprint 5,
  состав Sprint 6 утверждается отдельно).
- [ ] P1. **MVP-CDEK-TEST.** Подготовить тестовых продавцов СДЭК:
  договор продавца (самозанятость/ИП/ООО), его API-ключи и допуск
  платформы, тестовый контур `api.edu.cdek.ru`. Критерий: у первого
  тестового продавца есть подписанный договор и ключи; тестовый
  quote/create/status проходит по его подключению; в тестовом контуре
  нет реальных отправлений. Источник: решение владельца 18.12.2026. Спринт: —.
- [ ] P1. **MVP-CDEK-WIZARD (T2).** Сделать мастер подключения СДЭК в
  кабинете продавца `seller.localhand.store/delivery` по
  [ADR 0005](../stack/adr/0005-delivery.md):
  шаги договора с официальными ссылками СДЭК, получения ключей в
  `lk.cdek.ru`, форма `Client ID`/`Client Secret`, проверка read-only
  методом API, статусы и активация доставки только после проверки и
  подтверждения договора. Логин и пароль кабинета СДЭК не
  запрашивать; ключи хранить и изолировать по правилам `MVP-CDEK`, в
  маске, с заменой и удалением. Для разработки допустим тестовый
  контур `api.edu.cdek.ru`, боевые ключи — после подписанного
  договора. Критерий: продавец проходит путь от договора до статуса
  «Активен» без выхода из кабинета Local Hand, кроме сайта СДЭК;
  неверные ключи дают понятную ошибку без утечки секрета; без
  подтверждения договора активация недоступна; после активации в
  заказах появляются создание отправления, печатная форма и трек.
  Зависит от `MVP-CDEK`; тексты проходят Copywriter review.
  Источник: решение владельца 18.12.2026. Спринт: —.
- [ ] P0. **MVP-YK (T2).** Подключить реальную ЮKassa к существующему
  `PaymentProvider` по [ADR 0004](../stack/adr/0004-payments.md).
  Продавец разрешает Local Hand нужные операции в ЮKassa; ЮKassa выдаёт
  OAuth-токен. Секретные ключи магазинов не запрашиваем. Заказ и платёж
  за товар и доставку оформляются отдельно по каждому магазину. Деньги
  идут прямо на счёт продавца, без приёма средств, удержаний или выплат
  через Local Hand.
  До кода сверить поля OpenAPI ЮKassa и собрать contract-фикстуры (хеш и
  используемые пути перепроверены 17.12.2026). Критерий: сетевой
  адаптер OAuth/API, contract-тесты и сквозной проход в настоящем
  тестовом магазине: подключение, оплата, вебхук, сверка и один
  подтверждённый платёж при повторе или потерянном ответе.
  Отзыв доступа закрывает новые оплаты этого продавца; тестовый аккаунт
  нельзя использовать в live. Чеки и исполнение возвратов согласовать
  до live, возвраты — в `11-order-cancel-refund`. Источники: S3-1 и
  решение владельца 04.12.2026. Спринт: —.
- [ ] P0. **MVP-CDEK (T2).** Перевести прямую интеграцию СДЭК с общего
  аккаунта на договор продавца через отдельный change; решение
  зафиксировано в [ADR 0005](../stack/adr/0005-delivery.md). Действующий
  код и OpenSpec пока используют общий аккаунт. Продавец предоставляет
  API-ключи своего договора через защищённую форму из мастера
  `MVP-CDEK-WIZARD`; СДЭК выставляет счёт продавцу, продавец платит
  СДЭК напрямую.
  До live подтвердить у СДЭК допуск такого подключения и права ключа.
  Критерий: ключи изолированы по продавцам, хранятся зашифрованными и
  не попадают в логи или ответы API. Расчёт, накладная и сверка статусов
  используют одно договорное подключение; смена подключения не переводит
  старые заказы на другой договор. Если договора нет, заказ не переходит
  на общий аккаунт. Проверки: изоляция двух продавцов, тестовый путь от
  расчёта до трека и подтверждение, что начисления относятся к договору
  продавца. Источник: решение владельца 04.12.2026. Спринт: —.
- [ ] P0. **MVP-RESERVE (T2).** Ввести резерв товара на **60 минут**
  для оплаты по [поправке ADR 0004](../stack/adr/0004-payments.md) и
  согласовать отсчёт со сроком выбранного способа оплаты в ЮKassa.
  Это не TTL расчёта доставки: его не менять. До реализации
  определить серверный старт, границу и условия прекращения
  неоплаченного заказа. Критерий: из двух покупателей последний
  экземпляр резервирует один; покупатель видит срок до оформления и
  точное время окончания в заказе. Повтор не продлевает срок, а по
  окончании новая попытка не открывается. Пока результат оплаты
  неизвестен, товар не выставляется повторно. Проверены оплата на
  границе, задержанный вебхук и позднее списание с передачей в
  согласованный процесс сверки и возврата без дублей. Источник:
  решение владельца 04.12.2026. Спринт: —.
- [ ] P0. **MVP-OFFERS (T0).** Согласовать актуализированные три
  публичные оферты: Local Hand — продавец, Local Hand — покупатель,
  продавец — покупатель. Показать роли в ЮKassa и СДЭК, счёт за
  доставку продавцу, 60 минут на оплату и порядок проверки
  неподтверждённого платежа. Критерий: юрист и владелец сверили редакции
  с маршрутом денег, чеками, возвратом и обработкой ПДн; действия и
  версии сверены с матрицей акцепта. Реализация акцепта и выдачи копий —
  отдельная инженерная работа по юрпакету выше. Не публиковать до
  отдельного допуска. Источник: решение владельца 04.12.2026. Спринт: —.
- [ ] P0. **MVP-INFRA-SEC.** Настроить сетевую защиту сервера Selectel
  Katniss до деплоя приложения и реальных данных. Создать группу
  `localhand-web` в пуле `ru-6`: SSH 22 с ограничением частоты `ufw
  limit` и только по ключу, без привязки к одному IP из-за смены
  VPN-серверов; 80/443 со всех адресов, исходящий трафик разрешён;
  заменить `default` на порту сервера, не оставлять её рядом; включить
  `ufw` как второй слой. Критерий: снаружи недоступны 3000, 5432, 2019
  и остальные лишние порты; SSH только по ключу, пароль отключён,
  частота подключений ограничена; `default` не назначена; консоль
  Selectel остаётся аварийным доступом. Перед реальными данными
  рассмотреть WireGuard/Tailscale и закрыть публичный SSH. Источник:
  решение владельца 18.12.2026, [хостинг](../stack/hosting.md).
  Owner: owner/DevSecOps; срок: до реальных данных/live; спринт: —
  (Sprint 6). Сделано 18.12: пакеты обновлены, UFW включён, SSH 22
  `LIMIT` + key-only, пароль отключён, 80/443 открыты для Caddy;
  осталось заменить `default` в Selectel.

## P1

- [ ] P1. Провести консилиум всех ролей по жизненным циклам сущностей и
  модели товара/варианта. Критерий: протокол; ADR product/variant,
  order completion, seller terms; OpenSpec changes по capability;
  PBI/миграционный план; research по completion/seller terms приложен.
  Источник: owner 30.11.2026;
  [research](../../.scrum/sprints/5/tasks/S5-RESEARCH-entities/research.md) и
  [brief](../../.scrum/sprints/5/tasks/S5-RESEARCH-entities/brief.md).
  Спринт: — (post-Sprint 5).
- [ ] P1. Text review wave: инвентаризация и ревью всех пользовательских/
  публичных текстов по `docs/tasks/text-review.md`; W1 checkout/payment/
  delivery/errors, W2 catalog/orders/admin, W3 docs. Критерий: inventory,
  Copywriter + non-author review, `slop-check` + `motif-check` 0 на новых/изменённых строках (baseline отдельно), ложных
  обещаний 0, PR-гейт. Источник: owner 28.11.2026 + scrum-crew v0.6.
  Спринт: — (Sprint 4–5).
- [ ] P1. Q1.1 TDD/ATDD enforcement: RED/GREEN evidence, QA-аудит,
  3 PR без test-after. Критерий: PR-шаблон и аудит. Источник:
  quality-wave-1. Отложено до завершения целей S5 (решение 01.12.2026).
- [x] P1. Q1.2 top-level contract surface: shared-схемы и тестовый gate,
  PR #149, Sprint 5. Вложенные формы и consumer/provider ещё открыты:
  Q1.2b ниже. Источник: [S5-4](../../.scrum/sprints/5/tasks/S5-4/report.md).
- [ ] P1. Q1.3 Property/mutation: fast-check payments/authz, StrykerJS
  T2 ≥ 70% changed. Критерий: nightly, затем pre-merge gate. Источник:
  quality-wave-1. Спринт: — (кандидат: после утверждения состава Sprint 6).
- [ ] P1. Q1.4 Security: threat model payments/address, Semgrep PR,
  CodeQL/SBOM nightly, ASVS T2. Критерий: high/critical = 0. Источник:
  quality-wave-1. Спринт: — (кандидат: после утверждения состава Sprint 6).
- [ ] P1. Q1.5 Observability: SLO p95<500ms/error<1%/availability 99,5%,
  logs/metrics/alert/RUM. Критерий: SLO в бюджете. Источник:
  quality-wave-1. Спринт: — (кандидат: Sprint 7 после утверждения состава).
- [ ] P1. Q1.6 Performance: API p95 бюджеты, k6/autocannon
  checkout/payments. Критерий: бюджеты в CI. Источник: quality-wave-1.
  Спринт: — (кандидат: Sprint 7 после утверждения состава).

- [ ] Онбординг продавца: статус, ЮKassa, магазин. Критерий: продавец
  проходит путь до публикации товара. Источник: product.md. Спринт: —.
- [ ] P1. Импорт каталога из популярных CRM/учётных систем по
  e-commerce стандартам. Поддержать минимум CSV/XLSX, YML и CommerceML
  (1С/МойСклад): маппинг категорий, цен, остатков и фото; отчёт ошибок
  по строкам; идемпотентный повторный импорт без дублей. Критерий:
  продавец импортирует ≥ 20 товаров из файла 1С/МойСклад без ручной
  правки, повторный импорт не плодит дубли. Источник: идея владельца
  27.11.2026. Спринт: —. Не в Sprint 1.
- [x] Оформление заказа и тестовый путь оплаты. Критерий:
  оплаченный заказ, вебхук, идемпотентность. Источник: product.md.
  Спринт: —. Сделано: S2 checkout + S3 payments (PR #39/#41/#45),
  fake в тестовом контуре. Сетевой адаптер ЮKassa, его sandbox и
  live smoke остаются отдельными гейтами.
- [x] Интеграция СДЭК: расчёт, отправление, трек. Критерий: заказ
  получает трек и статус. Источник: product.md. Спринт: —. Сделано:
  S3-2 test contour/fake/live adapter, webhook/reconcile/manual (PR
  #47–#79); live-гейт — owner, перевод на договор и ключи продавца —
  `MVP-CDEK`.
- [ ] Цифровые товары: S3, защищённая ссылка, лицензия, возвраты.
  Критерий: цифровой заказ выдаётся после оплаты. Источник:
  product.md. Спринт: —.
- [ ] AI-агент: чат, ролевые tools, подтверждения, аудит, Selectel.
  Критерий: покупатель/продавец/админ получают свои сценарии,
  опасные действия подтверждаются. Источник: product.md. Спринт: —.
  **S6 scope (owner 30.11.2026):** buyer-only, read-only, без draft;
  seller read-only и черновики — S7; admin — после RBAC/owner-admin;
  см. `docs/stack/adr/0007-ai-agent.md`.
- [ ] Довести реестр UI до 200 проверенных компонентов в Storybook.
  Критерий: у каждого история и a11y-проверка. Источник:
  `docs/design/ui-registry.md`. Спринт: —.
- [x] Remote preview и домен на Selectel. Критерий: HTTPS-URL
  открывается. Источник: `docs/stack/hosting.md`. Сделано 18.12:
  `localhand.store` открывается по HTTPS (Caddy/Let's Encrypt), ручной
  деплой `scripts/deploy.sh`. Спринт: —.
- [ ] P1. Автоматический deploy workflow: GHCR-образы по SHA и SSH-деплой
  на Katniss. Критерий: push в `main` после зелёного `verify` собирает
  образы, выкладывает их, проверяет `/api/health` и умеет откатиться на
  предыдущий тег; секреты только в GitHub/на сервере. Источник:
  `docs/stack/hosting.md`. Спринт: —.
- [ ] P1. Включить и проверить бэкапы Katniss: инкрементальные бэкапы
  сетевого диска Selectel (2 полные цепочки) плюс nightly `pg_dump` с
  GPG в S3 и weekly restore-check. Критерий: есть свежие копии, тест
  восстановления БД и диска пройден, секреты не в Git. Источник:
  `docs/stack/hosting.md`. Спринт: —.
- [ ] Курировать палитру: ч/б + акценты, контраст, тёмная тема.
  Критерий: токены и WCAG-проверка. Источник: product.md. Спринт: —.

- [x] P1. Ввести layout system: `PageShell`/`Container`, 12-колоночная
  сетка, 8pt spacing, `Stack`/`Grid`/`Sidebar`/`Card`, единые высоты
  контролов, overlay и screenshot-тесты 320/768/1440; выровнять
  admin form/status, header, checkout. Критерий: элементы на общих
  направляющих, нет горизонтального overflow, скриншоты 3 breakpoint.
  Источник: design review владельца 27.11.2026. Сделано: PR #35,
  merge `5d91cc5`.

- [x] P1. Дефлейк `CheckoutPage` replay-навигации: тест «clears only the
  products returned by the checkout replay» упал в CI на main (#63,
  run 46131945941): `findByRole` поймал transient sr-only `h1`, после
  загрузки узел detached; локально 15/15 и 8 полных web-suite зелёные;
  rerun прошёл. Критерий: детерминированное ожидание
  навигации/заголовка (не просто увеличенный timeout), 20 полных
  web-suite подряд + CI зелёные, без ослабления проверок. Сделано в
  S5-8: location → loaded order list → sync heading; 20/20 web suite,
  PR #150 verify pass. Evidence в `.scrum/sprints/5/tasks/S5-8/`.
  Источник: CI main 28.11.2026. Спринт: — (S5-8).

- [ ] P1. TDD-first audit/repro delivery shipment: retrospective RED 3.1
  (owner exception до Q1.1/Sprint 5); восстановить RED до кода на
  изолированном repro или подтвердить mutation/e2e-покрытие и закрыть
  исключение. Критерий: RED падает до реализации, GREEN после, evidence
  в task-workspace; иначе исключение становится P1-долгом. Источник:
  close review #80, owner 28.11.2026. Спринт: — (Sprint 5).

- [ ] P1. **W3-P1-1 / AI LLM data claims:** официальные docs
  (`docs/stack/llm.md:15,21`, `docs/concept/product.md:196-199`) —
  требования; не смягчать. До live AI/PII и публичного AI/claims нужен
  письменный DPA/подтверждение РФ/no-training/zero-retention и
  legal-решение; продукт подтягиваем под docs. Owner: Legal + Architect;
  срок: до live AI/public launch; спринт: —.
  Источник: [review S5-7-w3](../../.scrum/reviews/S5-7-w3.md) §5;
  owner decision 02.12.2026 (B+C).

## P2

- [x] P2. **PBI-9 (аудит 102)** — сделано #106: 1024 100% — 48 px / 8 из 12 /
  3 строки; 1024@200% known exception accepted (Designer #106 P2-A),
  тест assert’ит явно. Критерий выполнен: 48/8/3 и датированное исключение.
  Источник: `copy-decisions.md`, `typography.md §3/§5`. Спринт: —.
- [ ] P2. **PBI-10 (аудит 102)**: page `scrollWidth` 390/794 на 320/768@200% —
  catalog/how-it-works cards вне H1/hero (H1/hero без overflow); включает
  order detail строку итога 320@200% (C6 residual).
  Критерий: page `scrollWidth === clientWidth` на 320/768@200%; full-page
  evidence; или датированное исключение. Owner: Frontend + Designer;
  срок: 25.12.2026. Источник: #106 review, `copy-decisions.md`,
  [C6 audit](../../.scrum/sprints/5/tasks/S5-1a-c6-c7/evidence/c6-audit.md).
  Спринт: — (Sprint 6/backlog).
- [ ] P2. **PBI-8 (аудит 102; ранее W2 PBI-4)**: `marketplace.sellers.point3`
  «Без комиссии с продаж» — обещание без подтверждённых условий; owner/legal,
  риск принят. Критерий: подтвердить 0% в v1 или убрать строку. Owner:
  owner/legal. Источник: copy audit 102, `copy-decisions.md`. Спринт: —
  (до публичного запуска).
- [ ] P2. W2 behavior/owner/legal: кнопки категорий, захардкоженные stats,
  demo-ссылка, «приведёт покупателей». «Без комиссии» — см. PBI-8
  (аудит 102). Не T0 copy; решить поведение/допустимость с владельцем,
  затем PBI. Источник: W2 audit
  `.scrum/reviews/text-site-audit.md`. Спринт: — (после Sprint 4).
- [ ] P2. Delivery webhook subscription: distributed lock для нескольких
  реплик API. Критерий: два инстанса одновременно проверяют
  `ORDER_STATUS` и создают ровно одну подписку (advisory lock/DB lease),
  тест на гонку. Источник: P2 ревью PR #68; v1 — один API-контейнер
  (`docs/stack/hosting.md`), ограничение зафиксировано в evidence.
  Спринт: —.
- [ ] P2. Batch payment reads для списков заказов (N+1): endpoint/поле
  payments в `/orders/mine` и `/seller/orders` или batch по ids.
  Критерий: один запрос на список, нет N+1; пагинация совместима.
  Источник: P3 ревью S3-1 B2. Спринт: —.

- [ ] Отзывы, рейтинги, рекомендации. Критерий: решение о скоупе и
  законности. Источник: product.md. Спринт: —.
- [ ] Managed PostgreSQL с репликой. Критерий: SLA и бэкапы. Источник:
  `docs/stack/hosting.md`. Спринт: —.
- [ ] Ужесточить `TRUST_PROXY` в production: отклонять `false` и CIDR с
  prefix 0, чтобы IP-лимит не становился общим. Критерий: env-тесты
  падают на `false` и `0.0.0.0/0`; `.env.example`/hosting.md совпадают.
  Источник: P2 ревью S1-1. Спринт: — (S1-5).
- [ ] Покрыть auth-тестами TTL-константу 5 минут и отсутствие телефона/
  кода в логах. Критерий: тест падает при смене TTL и при логировании
  тела. Источник: P2/P3 ревью S1-1. Спринт: — (S1-5).
- [ ] Требовать `DATABASE_URL` в production или проверять БД в `/health`.
  Критерий: старт без БД падает, а не отдаёт зелёный health. Источник:
  P2 ревью S1-1. Спринт: — (S1-5).
- [ ] OTP cleanup/retention, rollback SQL миграции, auth-метрики.
  Критерий: runbook и SQL отката, метрики запросов/ошибок. Источник:
  P3 ревью S1-1. Спринт: — (S1-5).
- [ ] Привязать demo-продавца к demo-user при seed. Критерий: demo-лавка
  открывается, `sellers.user_id` заполнен. Источник: design.md,
  перенос из S1-1. Спринт: — (S1-5).
- [ ] Убрать TOCTOU в blocked-guard магазина и publish товара:
  conditional UPDATE с `status <> 'blocked'`/`shops.status = 'published'`
  или row lock. Критерий: параллельный PATCH не обходит block, publish
  не проходит при конкурентном снятии магазина. Источник: P2 ревью S1-2,
  P3 ревью S1-3. Спринт: — (S1-5).
- [ ] Укрепить тестовую инфраструктуру API: не допускать silent skip
  DB-тестов без `DATABASE_URL_TEST`; при росте suite — отдельная
  схема/БД на файл вместо `fileParallelism: false`. Критерий: CI падает
  при пропуске DB-тестов, файлы изолированы. Источник: P3 ревью S1-2.
  Спринт: — (S1-5).
- [ ] Ограничить storefront ProductIdSchema int4 и убрать SQL из тела
  500 в non-production. Критерий: `/products/2147483648` → 400/404,
  ответы 500 generic. Источник: P3 ревью S1-3. Спринт: — (S1-5).
- [ ] Нормализовать пустой `imageUrl` в null в product API/UI.
  Критерий: `""` не сохраняется в БД, витрина трактует как отсутствие.
  Источник: P3 ревью S1-3. Спринт: — (S1-4b/S1-5).
- [ ] Добавить пагинацию и rate-limit на seller products. Критерий:
  список ограничен страницей, create/update лимитированы. Источник: P3
  ревью S1-3. Спринт: — (следующий change).
- [ ] Дописать в `product-management` spec partial edit, пустой PATCH и
  очистку null. Критерий: сценарии в дельте до archive. Источник: P3
  ревью S1-3. Спринт: — (S1-5).
- [ ] Заменить focus ring общей кнопки в `packages/ui` с яркого orange
  на контрастный ink/accent-text. Критерий: focus ≥3:1 на бумаге.
  Источник: P3 ревью S1-4a. Спринт: — (S1-5).
- [ ] Добавить axe-гейт (light/dark, 320/1440) в CI или e2e.
  Критерий: regression тёмной темы ловится автоматически. Источник: P3
  ревью S1-4a. Спринт: — (S1-5).
- [ ] Измерить LCP/perf и observability seller admin; при необходимости
  вынести admin-чанк. Критерий: LCP p75 < 2,5 с на среднем мобильном и лог frontend-ошибок. Источник:
  P3 ревью S1-4a. Спринт: — (S1-5).
- [ ] Добавить границу inverse-aside логина, чтобы в dark-теме панель не
  сливалась с формой. Критерий: визуальное разделение на 1024+ в обеих
  темах. Источник: P3 ревью S1-4a. Спринт: — (S1-5).
- [ ] Покрыть cache-пути guard 401 и logout тестами; в A/B сценарии
  использовать разных пользователей. Критерий: тесты падают при утечке
  seller-кэша между аккаунтами. Источник: P3 ревью S1-4a. Спринт: — (S1-5).
- [ ] На 401 в create/save/status-мутациях товара очищать кэш и вести на
  login (как SessionExpiredState). Критерий: истёкшая сессия при save не
  оставляет тупик. Источник: P3 ревью S1-4b. Спринт: — (S1-5).
- [ ] Показывать цену с двумя знаками после запятой (`1 234,50 ₽`).
  Критерий: `formatRubles` всегда 2 знака; тесты обновлены. Источник:
  P3 ревью S1-4b. Спринт: — (отдельный PBI).
- [ ] Добавить axe-сканы edit-dark и empty/error/no-shop, видимый
  focus-ring контейнера ошибки, защиту от гонки values при save.
  Критерий: axe 0 и тест гонки. Источник: P3 ревью S1-4b. Спринт: — (S1-5).
- [ ] Валидировать imageUrl по схеме http(s) до вывода в `<img>/<a>`.
  Критерий: javascript:/data: отклоняются. Источник: P3 ревью S1-4b.
  Спринт: — (следующий change).
- [ ] Добавить role=status/aria-live каталожному skeleton и ShopPage loading. Критерий: скринридер озвучивает загрузку; тест getByRole("status"). Источник: P3 ревью S2-1. Спринт: — (S2-4).
- [ ] Пометить `ProductListResponse` deprecated или удалить после окна совместимости. Критерий: нет неиспользуемых контрактов. Источник: P3 ревью S2-1. Спринт: — (S2-4).
- [ ] Добавить rate-limit на публичный каталог и политику логов q/500 error id. Критерий: 429 на burst, q не в логах. Источник: P3 ревью S2-1. Спринт: — (S2-4).
- [ ] Убрать stale closure/hydration race в CartContext: functional
  setCart/reducer и isHydrated-gate. Критерий: два add в одной задаче не
  теряют товар; add до hydrate не перезаписывает storage. Источник: P3
  ревью S2-2. Спринт: — (S2-4).
- [ ] Довести мобильные тач-зоны шапки до 44×44 (cart/menu), focus после
  remove и перенос длинного h1 ProductPage. Критерий: 44×44 и no
  overflow на 320. Источник: P3 ревью S2-2. Спринт: — (S2-4).
- [x] Добавить пагинацию в `GET /orders/mine` и `GET /seller/orders`:
  курсор по `(created_at, id)`, `limit` по умолчанию 20, `nextCursor` в
  ответе. Сделано в 09, archived 02.12.2026; [spec orders-list](../../openspec/specs/orders-list/spec.md).
  Источник: P2 ревью S2-3a.
- [ ] Добавить метрики checkout/409/429 без PII. Критерий: метрики в логах/системе, без телефона/комментария. Источник: P3 ревью S2-3a; `Cache-Control: no-store` на PII-ответах заказов уже сделан в S2-4. Спринт: —.
- [ ] Починить test-helper `countAdvisoryWaiters` для signed bigint hash; добавить CI fail-fast для orders DB suite. Критерий: тест с отрицательным hash, skip не молчит. Источник: P3 ревью S2-3a. Спринт: — (S2-4).

- [ ] P2. Ozon Доставка как второй перевозчик: отдельный adapter за
  существующим provider seam, contract/B2B, тарифы; после стабильного
  СДЭК. Критерий: quote/create/track на Ozon в тестовом контуре, без
  изменения orders/UI. Источник: S3-2 task 4.2/product.md. Спринт: —.

- [ ] P2. W3 text findings §6 (10): clichés/future-claims, H1 после
  #106, аудит 102 после #103, CDEK status, postmortems, английский
  runbook, P2 в P3-разделе backlog, «чекаут/checkout». Owner: host-
  владельцы per review (PO/Designer/Copywriter/Architect/Backend/SM);
  срок: 09.12.2026; спринт: —. Источник: [review](../../.scrum/reviews/S5-7-w3.md) §6.

## P3

- [ ] P3. Изоляция auth DB-тестов: отдельная схема/БД на файл или
  serial; CI fail-fast на skipped. Критерий: нет флейков users/otp.
  Источник: B2 verify флейк. Спринт: —.
- [ ] P3. axe error/retry/manual_review состояний списков и оплаты.
  Критерий: 0 serious/critical на error/retry. Источник: P3 ревью S3-1.
  Спринт: —.

- [ ] Зафиксировать `Cache-Control: no-store` для PII-ответов заказов в
  OpenSpec. Критерий: сценарий в `checkout-orders` (дельте) требует
  заголовок на 201/200; реализация и DB-тест уже есть (S2-4).
  Источник: P3 ревью S2-4. Спринт: —.
- [ ] Добавить `Cache-Control: no-store` на `/auth/me` (профиль с
  телефоном). Критерий: заголовок на 200/401, тест. Источник: P3
  ревью S2-4. Спринт: —.
- [ ] Расширить axe на admin-страницы (shop/products/orders,
  light/dark, 320/1440) и закрыть находки. Критерий: 0
  serious/critical в отчёте. Источник: P3 ревью S2-4. Спринт: —.
- [ ] Собрать field p75 LCP (RUM или Lighthouse с CPU/network
  throttling на реальном стенде); lab smoke S2-4 — owner-approved proxy v1,
  field p75 остаётся DoD для публичного запуска. Критерий: field p75 < 2,5 с на `/` и
  `/checkout`. Owner: DevSecOps/owner; срок: до публичного запуска.
  Источник: P3 ревью S2-4; Sprint 5 retro. Спринт: —.

- [ ] P3. Закрыть долг ревью delivery UI: переименовать `role` prop
  `DeliverySummaryCard` → `viewer`, расширить assert raw-кодов
  (`tariffCode/pointCode/cityCode`), согласовать `totalKopecks` с
  доставкой в фикстурах, seller-ярлык `quoted` «Требует отправки»,
  добавить mobile-строку доставки в `AdminOrdersPage`, axe/e2e/LCP для
  `/orders`, `/orders/:id`, `/admin/orders/:id` 320/1440 light/dark.
  Источник: P3 ревью #63. Спринт: — (3.10).
- [ ] P3. Product dimensions: `aria-describedby` на fieldset подсказки,
  единый источник лейблов/правил, boundary-тесты 100000/300 и
  `aria-describedby`, axe для `/admin/products/new`. Источник: P3
  ревью #64. Спринт: — (3.10).
- [ ] P3. Уточнить в `docs/quality/methodologies.md` §2 границы путей
  подсчёта PR: включить `.github/**` и root-конфиги (`package.json`,
  `tsconfig*.json`, `.githooks/**`) либо явно сказать, что они не
  считаются. Источник: P3 ревью #69. Спринт: —.
- [ ] P3. Seller admin delivery card: скрывать sentinel-строки «Не указан»
  для manual/legacy snapshot и добавить тест; buyer-карточка уже скрывает.
  Источник: P3 ревью #75. Спринт: —.
- [ ] P3. DeliverySummaryCard legacy: negative-assert, что normal snapshot
  не показывает пояснение «город/ПВЗ/получатель не сохранены»; уйти от
  сравнения с копирайт-строкой к data-level признаку. Источник: P3 ревью
  #75. Спринт: —.
- [ ] P3. Polling seller delivery: тест, что 502/network не останавливает
  polling (только 401/404), либо убрать утверждение из evidence.
  Источник: P3 ревью #75. Спринт: —.
- [ ] P3. Убрать dead web-маппинг `delivery_already_created` в
  `AdminDeliveryCard` (API больше не возвращает). Источник: P3 ревью #76.
  Спринт: —.
- [ ] P3. Threat model: property/DB-инварианты (event idempotency) —
  указать fact-файл `schema.delivery.db.test.ts`, не смешивать с
  property. Источник: P3 ревью #76. Спринт: —.

- [ ] P2. Добавить фильтры и поиск в списки заказов: статус, дата,
  магазин, сумма; сохранять в URL, contract/edge/e2e и a11y. Критерий:
  фильтры не ломают cursor-пагинацию 09, чужие заказы не попадают.
  Источник: owner 02.12.2026; 08 proposal. Спринт: —.

- [ ] P2. **PBI-09-plan**: проверить планы count/keyset списков заказов
  покупателя и продавца при разной селективности. Сравнить первую и
  следующую страницы на PostgreSQL 18 с 10 000 заказов в скоупе без
  форсирования индексов; зафиксировать `EXPLAIN (ANALYZE, BUFFERS)` и
  HTTP p95. Критерий: p95 ≤ 500 мс, причины `Seq Scan` подтверждены,
  целесообразность индекса или оптимизации обоснована измерениями.
  Миграция не входит в `09`. Owner: Backend (QA — замеры). Спринт: —.
  Источник: [D8, замер и планы](../../.scrum/sprints/5/tasks/S5-2-gates/evidence/perf-run.txt).

- [ ] P3. Проверить аварийное завершение opt-in browser runner, когда
  лидер process group вышел, а дочерний процесс остался. Критерий:
  прерывание не оставляет процессов своего стенда и не останавливает
  чужие. Owner: QA; срок: 09.12.2026; спринт: —.
  Источник: [повторное ревью S5-2-gates](../../.scrum/reviews/05-S5-2-gates-round1.md).

- [ ] P3. Access-log тест списков: фильтровать строки по конкретному
  `req.url`/`res.statusCode`, а не проверять route/status/duration по
  всему потоку. Критерий: потеря метаданных одной коллекции валит тест.
  Owner: Backend; срок: 09.12.2026; спринт: —.
  Источник: ревью S5-2-fixes-api.

- [ ] P3. B4: закрыть риск обхода spy прямого вызова локального loader
  на пустой странице. Критерий: тест наблюдает контракт сервиса, а не
  только seam. Owner: Backend; срок: 09.12.2026; спринт: —.
  Источник: ревью S5-2-fixes-api.

- [ ] P3. B9: вернуть счётчик SQL для cursor-страницы, не только первой
  и пустой. Критерий: `limit=1&cursor=...` — фиксированное число SQL.
  Owner: QA; срок: 09.12.2026; спринт: —.
  Источник: ревью S5-2-fixes-api.

- [ ] P3. B10: нормализовать pathname перед redaction (trailing slash,
  proxy-префикс) или явно принять 404-случай. Критерий: query с cursor
  не попадает в access-log для известной ручки в любой форме.
  Owner: Backend/Security; срок: 09.12.2026; спринт: —.
  Источник: ревью S5-2-fixes-api.

- [ ] P3. Log redaction: не отключать serializer при custom logger в
  production; добавить безопасный serializer или явный запрет. Критерий:
  production transport не может молча снять redaction. Owner:
  Backend/Security; срок: 09.12.2026; спринт: —.
  Источник: security-ревью S5-2-fixes-api.

- [ ] P3. no-store: покрыть 500 и schema-validation 400 (`limit=0`)
  обеих коллекций, не только 200/семантический 400/401. Owner: QA;
  срок: 09.12.2026; спринт: —.
  Источник: security-ревью S5-2-fixes-api.

- [ ] P3. Rate limit на `/orders/mine` и `/seller/orders`
  (pre-existing): оценить бюджет count/keyset и добавить лимит, если
  нужен. Owner: Backend/Security; срок: 09.12.2026; спринт: —.
  Источник: security-ревью S5-2-fixes-api.

- [ ] P3. Browser 20→20 обеих ролей в opt-in e2e: расширить фикстуры
  до ≥45 заказов и проверить focus/live DOM на двух полных страницах.
  RTL уже покрывает AC; browser — дополнительная страховка. Owner: QA;
  срок: 09.12.2026; спринт: —.
  Источник: code review S5-2-fixes-web.

- [ ] P3. Различить доступные имена region и navigation списка заказов
  (сейчас оба «Страницы заказов»). Owner: Frontend; срок: 09.12.2026;
  спринт: —. Источник: a11y review S5-2-fixes-web.

- [ ] P3. `failedStorageWrites` — module-global Set; сбрасывать/скоупить
  при смене сессии, если появится cross-user сценарий. Owner: Frontend;
  срок: 09.12.2026; спринт: —. Источник: code review S5-2-fixes-web.

- [ ] P3. Убрать тестовый hook `data-order-list-live` из production-
  разметки или заменить scoped-селектором. Owner: Frontend;
  срок: 09.12.2026; спринт: —. Источник: code review S5-2-fixes-web.

- [ ] P3. RTL: assert фокус после Prev у buyer/seller (сейчас покрыт
  только browser e2e). Owner: Frontend; срок: 09.12.2026; спринт: —.
  Источник: повторное code review S5-2-fixes-web.

- [ ] P3. `focusOrderListStateHeading` оставляет `tabIndex=-1` на
  заголовке; при необходимости сбрасывать после blur. Owner: Frontend;
  срок: 09.12.2026; спринт: —.
  Источник: повторное code review S5-2-fixes-web.

- [ ] P2. Остаток S3-4: мобильная точка входа продавца в header на <lg
  и badge корзины по content-box. Критерий: вход доступен на 320, badge
  не переполняется; после изменения — повторный axe 0 serious/critical.
  Owner: Frontend (Designer — UX); срок: 09.12.2026; спринт: —.
  Источник: S3-4; 09 DoR residual. Axe текущих страниц уже закрыт D5.

- [ ] P2. **Q1.2b**: nested/optionality и consumer/provider contract tests.
  Покрыть exact shapes вложенных response-payload (OrderSummary, OrderItem,
  DeliverySnapshot, ShopSummary, ProductCard, SellerProduct, SellerShop,
  OrderPayment), fingerprint типов/optionality и хотя бы один реальный
  web↔API checkout/orders contract test, а также payload-manifest guard
  для response-схем без суффикса/не-объектных. Критерий: добавление
  optional или смена типа вложенного поля валит CI. Owner:
  Backend+Frontend; срок: 10.12.2026; спринт: —. Источник: ревью S5-4;
  quality-wave Q1.2.

- [ ] P3. `CheckoutPage` test «disables the submit button while checkout
  is pending» ждёт тот же sr-only `h1`, что и replay; отдельного
  падения нет, но паттерн тот же. Детерминированное ожидание.
  Owner: Frontend/QA; срок: 09.12.2026; спринт: —.
  Источник: S5-8 report.

- [ ] P3. i18n scanner: alias без static `i18nKey` (например,
  `I18nTrans`) не даёт warning; policy сейчас только для имени
  `Trans`. Owner: Architect/QA; срок: 09.12.2026; спринт: —.
  Источник: S5-8 scanner policy.

- [ ] P3. i18n scanner: покрыть тестом self-closing `<Trans i18nKey="…" />`
  и, желательно, `<I18n.Trans>`; ветка кода есть, coverage строк 187-188
  неполный. Owner: QA; срок: 09.12.2026; спринт: —.
  Источник: review S5-8.

- [ ] P3. W3 polish §7 (13): verify-состав, «6 доков», штампы, ПII,
  W2/W3, дубль пагинации, CDEK snapshot, agent-eval.yml, placeholder.
  Owner: host-владельцы per review; срок: 09.12.2026; спринт: —.
  Источник: [review](../../.scrum/reviews/S5-7-w3.md) §7.

- [ ] P2. **08 external gates (owner/DevSecOps/legal).** До включения
  `MANUAL_EVIDENCE_FILES_ENABLED` и live/public закрыть: внешний
  AV-сканер (`scan-status`, pending/clean/infected), live S3 smoke
  (private bucket/CORS/presigned/cleanup), числовой срок хранения
  audit/evidence/ack/orders, формальный legal review и DPA/публикация.
  Критерий: контракт и evidence по каждому гейту; флаги manual/files
  остаются off до допуска. Источник: ADR 0008, D6/D7 report, D5 audit.
  Owner: owner/legal/DevSecOps; срок: до live/public; спринт: —.
- [ ] P3. **`order.error.title` NBSP**: вынести неразрывный пробел в
  i18n-значение (сейчас ключ вне C6 owns; follow-up i18n). Критерий:
  значение в `ru.ts` с NBSP, тест 1:1, typography 320@200% зелёный.
  Owner: Copywriter + Frontend; срок: 25.12.2026; спринт: —.
  Источник: [C6 audit](../../.scrum/sprints/5/tasks/S5-1a-c6-c7/evidence/c6-audit.md).

- [ ] P1. Закрыть 4 просроченных действия postmortem 01
  (`encoded-path log redaction`, срок 09.12.2026): custom logger не
  отключает serializer; нормализация pathname для absolute-form/trailing
  slash; encoded-path в security-чеклист T1; rate limit на списках
  заказов. Критерий: evidence по каждому или явное решение владельца с
  owner/сроком. Owner: Backend/Security/SM/QA; срок: 25.12.2026;
  спринт: 6 (после команды владельца). Источник:
  [postmortem 01](../quality/postmortems/01-log-redaction-encoded-path.md),
  [retro Sprint 5](../../.scrum/sprints/5/retro.md).
- [ ] P1. Реализовать change `11-order-cancel-refund` (код, PR A–E):
  case/refund state machines, auto/manual matrix, ЮKassa refunds, CDEK
  returns, UI/a11y/e2e, threat model evidence; feature flag
  `ORDER_CANCEL_REFUND_ENABLED=false` по умолчанию. Критерий: все tasks
  11 `[x]`, `pnpm verify`, threat/e2e/axe, runbooks/rollback; live —
  внешний гейт. Owner: Architect/Backend/Frontend; срок: Sprint 6 (после
  команды владельца). Источник:
  [change 11](../../openspec/changes/11-order-cancel-refund/tasks.md),
  PR #176.
