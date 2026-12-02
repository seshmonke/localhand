# Повторное ревью: S5-2-gates

**APPROVE для test/evidence PR** · `09257a5..602b867` · 02.12.2026.
[PR #143](https://github.com/seshmonke/localhand/pull/143) ·
[первый раунд](05-S5-2-gates.md). Вердикт по архиву не меняется.

1. D5 явно указан как **PARTIAL** в [отчёте](../sprints/5/tasks/S5-2-gates/report.md)
   и [передаче](../sprints/5/tasks/S5-2-gates/handoff.md). 20↔5
   проверено; announcement на равноразмерных страницах остаётся в
   [S5-2-fixes-web](../sprints/5/tasks/S5-2-fixes-web/brief.md).
2. Обычный discovery исключает оба спека. Изоляция подтверждается
   приватным Unix-сокетом, живым родительским процессом и точным URL до
   HTTP и фикстур; runner подтверждает свежую PostgreSQL и отключённые
   провайдеры. [Оба отказа](../sprints/5/tasks/S5-2-gates/evidence/browser-discovery-refusal-round1.txt)
   — exit 1 и ноль TCP/HTTP/POST. [Управляемый прогон](../sprints/5/tasks/S5-2-gates/evidence/browser-opt-in-round1.txt)
   — 11/11, реальный checkout, ноль вызовов доставки, бюджеты не ослаблены.

Неблокирующее замечание: exit лидера process group при оставшихся
потомках не покрыт аварийным тестом. Штатный cleanup подтверждён.
Ревьюер сверил diff и evidence, не запускал заново load или suite.
