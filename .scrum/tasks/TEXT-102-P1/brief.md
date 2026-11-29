# Brief: TEXT-102-P1 — seller CTA enabled

> **Context:** `status: active` · `updated: 2026-11-29` · `owner: scrum-worker` ·
> `sprint: — (post-sprint T1)` · `task: TEXT-102-P1` ·
> `change: No spec change: copy + CTA state` ·
> links: [audit](../../../reviews/102-full-copy-audit.md) ·
> [decisions](../../../../docs/design/copy-decisions.md) ·
> [content](../../../../docs/design/content.md)

## Objective

Owner decision 29.11.2026: онбординг продавца открыт. Включить seller CTA
на витрине: `marketplace.sellers.cta` = «Стать продавцом», кнопка
enabled, ведёт на `/login` (после входа — `/admin`). Убрать «Скоро».

## AC

- [ ] CTA — ссылка `Link to="/login"` (или эквивалент), не `disabled`;
  текст «Стать продавцом».
- [ ] Тест: ссылка существует, href `/login`, не disabled; старый
  disabled/«Скоро» тест удалён/переписан.
- [ ] TDD: RED до кода, GREEN после; evidence.
- [ ] `marketplace.sellers.cta` в `ru.ts` обновлён; ключи не менялись.
- [ ] `pnpm verify` 0; `check:i18n` 0; e2e 13; axe 88/0; bundle.
- [ ] PBI/og/T0-тексты не тронуты; state/board/specs не трогать.

## Tier

T1: behavior change (CTA enabled), TDD обязателен.

## Выход

`.scrum/tasks/TEXT-102-P1/` report/handoff/evidence; PR <600; не мержить.
