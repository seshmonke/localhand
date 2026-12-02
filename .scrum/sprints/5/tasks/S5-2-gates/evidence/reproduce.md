# Воспроизведение S5-2-gates

Все команды — из корня Linux-worktree с установленными зависимостями,
Node/pnpm, PostgreSQL 18 (`pg_config` в PATH) и Chromium Playwright.
Worktree не должен содержать `.env` для API или production build web.

## Browser, axe и preview: отдельный opt-in

```bash
evidence=.scrum/sprints/5/tasks/S5-2-gates/evidence
node "$evidence/pagination-browser.mjs"
```

Runner собирает `pnpm build` с флагами off, делает свежую БД через приватный
Unix-сокет PostgreSQL без TCP и выполняет миграции. Перед запуском
Playwright проверяет, что БД принадлежит этому кластеру, `users/orders`
пусты, dev SMS включён, платежи, доставка и S3 выключены. Fastify и
`pnpm preview` занимают собственные loopback-порты; URL/БД чужого стенда
передать нельзя. Preflight конфигурации и сидера подтверждает URL через
закрытый Unix-сокет живого родительского runner; запросов к маршрутам
доставки нет. По завершении runner останавливает свой стек и удаляет БД.

Ожидается 11/11, включая 8 axe-сканов и 5 LCP-замеров на роль
(p75 < 2500 мс, CDP Slow 4G, CPU ×4). D5 остаётся частичным:
20↔5 проверено, живое объявление на 20→20 не закрыто.
JSON Playwright с axe/LCP attachments — в
`apps/web/test-results/orders-pagination-report.json`. Не коммитьте
полный JSON, traces и сырые API-логи: они могут содержать сессии.

### Проверки запрета общего и неконтролируемого запуска

```bash
pnpm --filter @localhand/web test:e2e --list
node "$evidence/pagination-refusal-probe.mjs"
```

В обычном списке отсутствуют `orders-pagination*.spec.ts`. Проба
подставляет неуправляемый loopback-стенд, чей health утверждает dev
SMS, и запускает выделенный Playwright-конфиг без маркера и с
поддельными переменными без сокета. Оба дочерних прогона должны дать
exit 1 до TCP/HTTP/POST; exit 0 самой пробы означает, что отказ
подтверждён. Исторический прогон на бандле `b8cbf2d` сохранён в
[browser-predecessor.txt](browser-predecessor.txt); подключение
стороннего preview текущим runner не поддерживается.

## D8 — отдельно, browser/preview и verify остановлены

D8 остаётся отдельным прежним замером. Ниже пример со свежим локальным
кластером; используйте свободный порт, не подключайтесь к чужой БД.

```bash
evidence=.scrum/sprints/5/tasks/S5-2-gates/evidence
runtime=node_modules/.s5-2-gates-perf
pgbin="$(pg_config --bindir)"
install -d -m 700 "$runtime"
export PGHOST=127.0.0.1 PGPORT=55472 PGUSER="$(id -un)"
"$pgbin/initdb" -D "$runtime/pg" -A trust --no-locale --encoding=UTF8
"$pgbin/pg_ctl" -D "$runtime/pg" -l "$runtime/pg.log" \
  -o '-h 127.0.0.1 -p 55472 -c unix_socket_directories=' -w start
"$pgbin/createdb" pagination_perf
perf_db="postgresql://$PGUSER@$PGHOST:$PGPORT/pagination_perf"
pnpm build
env -i PATH="$PATH" HOME="$HOME" NODE_ENV=test DATABASE_URL="$perf_db" pnpm db:migrate
env -i PATH="$PATH" HOME="$HOME" DATABASE_URL="$perf_db" \
  node "$evidence/pagination-perf.mjs"
```

Harness сам стартует настоящий Fastify на `127.0.0.1:33093` и проверяет
`smsProvider: dev`. Требует свежую мигрированную БД; для повтора пересоздайте
только выделенную `pagination_perf`. Exit 0 — оба гейта прошли; exit 2 —
HTTP и EXPLAIN собраны, но нарушен бюджет или индексный план. При успешном
прогоне на исходном коде ожидается exit 2 по индексному плану; другие
ошибки — не результат гейта. Остановите свой PostgreSQL:

```bash
"$pgbin/pg_ctl" -D "$runtime/pg" -m fast -w stop
```
