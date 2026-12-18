Sprint 5 · **S5-c-b2b / S5-1a** · `08-order-lifecycle` · **T2**. Снимок на `1e42db5`.

- Продавец подтверждает ручную доставку с доказательством и подтверждением. Для СДЭК действие доступно после статуса перевозчика «Доставлено».
- Сервер проверяет версию и хеш подтверждения продавца и сам выбирает версию и хеш для поиска подтверждений покупателя. Поля `buyerTermsVersion`/`buyerTermsHash` не входят в запрос seller deliver. [Дизайн активного change 08](https://github.com/seshmonke/localhand/blob/1e42db547622d0b81bc87ed69d58be27883cd04e/openspec/changes/archive/2026-12-18-08-order-lifecycle/design.md).
- `MANUAL_DELIVERY_API_ENABLED`, `MANUAL_EVIDENCE_FILES_ENABLED` и UI-флаги продавца по умолчанию выключены. Новый серверный флаг относится к buyer ack и ручному seller deliver; не заменяет файловый гейт. Релиз не согласован; юридические условия, сроки и памятка остаются открытыми. Change 11 не меняется.

## Гейты

- [CI verify](https://github.com/seshmonke/localhand/actions/runs/46646180348/job/142637922362) — success на `1e42db5`; [review-gate](https://github.com/seshmonke/localhand/actions/runs/46646180341/job/142637921601) блокирует мерж. 1094 добавленные строки кода и тестов из допустимых 1200.
- [Brief](https://github.com/seshmonke/localhand/blob/1e42db547622d0b81bc87ed69d58be27883cd04e/.scrum/sprints/5/tasks/S5-c-b2b/brief.md) · [Report](https://github.com/seshmonke/localhand/blob/1e42db547622d0b81bc87ed69d58be27883cd04e/.scrum/sprints/5/tasks/S5-c-b2b/report.md) · [Evidence](https://github.com/seshmonke/localhand/tree/1e42db547622d0b81bc87ed69d58be27883cd04e/.scrum/sprints/5/tasks/S5-c-b2b/evidence).
- `Doc change:` дельта и дизайн активного 08. Полнота RED и T2 evidence, совместимость и откат — предмет повторного независимого Scrum и security/a11y ревью. Browser e2e и остальные гейты 08 не закрываются этим PR.
- `Text:` [Copywriter review исходного текста](https://github.com/seshmonke/localhand/blob/1e42db547622d0b81bc87ed69d58be27883cd04e/.scrum/sprints/5/tasks/S5-c-b2b/evidence/copy-review.md); две новые строки для `manual_delivery_disabled` ещё не одобрены. Ревью текста — не юридическое одобрение.

До закрытия гейтов PR остаётся черновиком, флаги — off. Выключение флагов не отменяет записанные переходы; порядок выкладки и отката должен пройти ревью.
