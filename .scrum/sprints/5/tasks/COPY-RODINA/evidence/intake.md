# Входные проверки

| Команда | Exit | Результат |
|---|---:|---|
| `OPENSPEC_TELEMETRY=0 openspec list` | 0 | Два активных change: `08-order-lifecycle`, `10-ai-agent`; эта задача их не меняет. |
| `python3` — проверка ссылок Markdown и снимка карты по `state.json` и `board.json` | 0 | 10 ссылок карты и 3 ссылки брифа существуют. Дата, фаза, цикл и перечисленные задачи согласованы с источниками. |
| `git diff --check -- .scrum/README.md` | 0 | Замечаний по пробелам нет. |
| `pnpm exec prettier --check .scrum/README.md .scrum/sprints/5/tasks/COPY-RODINA/brief.md` | 0 | Оба файла отформатированы. |
| `pnpm check:public` | 0 | В 1244 отслеживаемых файлах совпадений с шаблонами секретов и ПДн нет. Не проверяет неотслеживаемые артефакты. |
