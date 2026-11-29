# 112 — готовые UI-компоненты для AI-чата/панели

Дата: 2026-11-29. Статус: research recommendation; утверждение — Architect/owner. Реестр фиксирует статусы reference/candidate/rejected.
Скоуп: только UI-слой панели агента. Код, спеки и state не менялись.
Метод: официальные docs, npm registry (`/latest`), GitHub API, Bundlephobia.
Все версии и лицензии проверены 2026-11-29.

## Главное

Vercel AI Elements **переехал в shadcn/ui** и deprecated с конца ноября
2026; новый дом — `ui.shadcn.com/docs/ai-elements`, Base UI-вариант
(`/base/...`, registry style `base-*`). Совпадает с нашим стеком: копируемый
код, Tailwind 4, Base UI 1.9, без чужого runtime. Основной путь — shadcn AI
Elements (base) + собственный SSE/state; assistant-ui — fallback для
branching/threads/attachments. CopilotKit, nlux, chatscope, DeepChat и
старый Vercel AI Elements — не брать.

## Кандидаты

| Кандидат | Версия | Лицензия | React 19 | Tailwind 4 | База | Streaming / tools | a11y | Bundle / deps | Вердикт |
|---|---|---|---|---|---|---|---|---|---|
| **shadcn AI Elements (base)** | docs 2026-11 | MIT | ✅ 19.3 | ✅ | **Base UI** | композиция: Chat, Message, Trace, Tool, Confirmation, Sources, Inline Citation; state — снаружи | `role=log`, `aria-relevant=additions`, `aria-busy`; Collapsible — Base UI | копия + `@shadcn/react` 0.3.1 (56 KB unpacked, 0 deps) | **основной** |
| Vercel AI Elements (legacy) | npm `ai-elements` 1.9.1 | Apache-2.0; repo — NOASSERTION | ✅ | ✅ | Radix (старый shadcn) | ✅ | средняя | stub 9 KB, 0 deps | не брать; только гид по миграции |
| `@ai-sdk/react` | 4.0.189 | Apache-2.0 | ✅ peer `^19.2.1` | n/a | n/a | транспорт + типы `UIMessage`, approvals | n/a | 71 KB gz, 6 deps | опционально; у нас свой SSE |
| **assistant-ui** | `@assistant-ui/react` 0.15.38 | MIT | ✅ | ✅ | Base UI registry + **Radix runtime** | ✅ runtime: tools, approvals, branching, threads | сильные примитивы, `data-*`; явного `role=log` в docs нет | 273 KB gz, 10 deps (`radix-ui`, `zustand`, `zod`) | **fallback** |
| CopilotKit | `react-ui` 1.90.2; v2 `2.0.0-rc.68` | MIT | ✅ | частично: свой `styles.css` | Radix внутри | ✅ AG-UI, HITL | не аудирован | 1.6 MB + core 11.3 MB unpacked, 31 deps (`lit`, `rxjs`, `recharts`, `katex`) | **не брать** |
| Prompt Kit | registry 2026-09 | MIT | ✅ | ✅ | **Radix** (`asChild`) | презентационные | ок | копия; tooltip + textarea | точечно |
| chatscope | 2.1.1 | MIT | peer ✅ | ❌ SCSS/CSS modules | нет | базовый | устарел | 719 KB; publish 2025-05 | не брать |
| DeepChat | 2.5.1 | MIT | wrapper | ❌ shadow DOM | нет | ✅ | внутри Web Component | 6.9 MB | не брать |
| nlux | 2.17.1 | **MPL-2.0** | ❌ peer `^18` | ❌ | своя | базовый | 2024, stale | 346 KB | **не брать** |
| Kibo UI | 41 компонент | MIT | ✅ | ✅ | Radix | AI-чата нет | n/a | generic registry | не для чата |

Вспомогательные:

| Пакет | Версия | Лицензия | Зачем | Замечание |
|---|---|---|---|---|
| `use-stick-to-bottom` | 1.1.6 | MIT | автоскролл | не нужен: MessageScroller заменяет |
| `react-virtuoso` | 4.18.24 | MIT | виртуализация длинных тредов | 19 KB gz, 0 deps; брать при >100 сообщений |
| `react-markdown` | 10.1.0 | MIT | markdown | 35 KB gz + `rehype-sanitize` 6.0.0 |
| `streamdown` | 2.8.1 | Apache-2.0 | streaming-markdown | 161 KB gz, 16 deps; уже sanitize/harden |
| `react-textarea-autosize` | 8.5.9 | MIT | autosize composer | 3 deps; можно заменить CSS `field-sizing` |
| `@base-ui/react` | 1.9.0 | MIT | Dialog/Drawer/Popover/Collapsible/Tooltip | уже в стеке; tree-shakable |

## Три рекомендации

### 1. Основной путь — shadcn AI Elements (base), код копируем

Почему: единственный вариант без чужого state и runtime; Base UI — наша
база; Tailwind 4 и CSS-переменные; компоненты презентационные, значит
наш SSE-контракт и Zod-схемы остаются хозяевами. `MessageScroller` —
отдельный переносимый примитив с правильным streaming-скроллом и
`role=log`. `Confirmation` — это `Item` + `Button`, без AI SDK.

Цена: компоненты надо переписать под ч/б брутализм, перевести строки,
добавить свои product cards и tool registry. AI SDK не тянем.

### 2. Fallback — assistant-ui с Base UI registry

Брать, если в спринте нужны branching, редактирование сообщений,
thread list, attachments и approvals сразу. Ставится через shadcn CLI
со style-aware URL; примитивы принимают и `asChild`, и `render`.
Цена: 273 KB gz и 10 зависимостей, включая `radix-ui` и `zustand`;
второй primitive-стек рядом с Base UI. Runtime можно обернуть через
`ExternalStoreRuntime`, но модель сообщений всё равно станет чужой.
Поэтому — только fallback, не первый выбор.

### 3. Что не брать

- **CopilotKit** — обязательный runtime (`CopilotRuntime` + AG-UI),
  v2 в RC, стабильная v1 — legacy; 31 зависимость, `lit`, `rxjs`,
  `recharts`; свой CSS. Для SPA + Fastify + SSE это лишний слой.
- **nlux** — MPL-2.0 (file-level copyleft) и peer только React 18.
- **chatscope / DeepChat** — устарели/изолированы shadow DOM, стили
  Tailwind не пробрасываются.
- **Vercel AI Elements legacy** — deprecated, Radix, repo без внятной
  лицензии; копировать оттуда нельзя.
- **Prompt Kit целиком** — Radix `asChild` не совместим с Base UI;
  можно взять идеи, но не код без переписывания.

## Integration plan для Local Hand

### Где живёт

- `packages/ui/src/ai/` — новые компоненты; экспорт через `index.ts`.
- `packages/ui/components.json` — нет; создать с `style: "base-rhea"`
  (префикс `base-` = Base UI), `rsc: false`, aliases на
  `@localhand/ui/*`. Если CLI конфликтует с монорепо — копировать JSON вручную.
- `apps/web/src/features/agent/` — state, SSE, tool registry, layout.
- `packages/shared` — Zod-схема частей сообщения (общая с API).

### Что копируем и адаптируем

1. `message-scroller` + `@shadcn/react` — тред, анкоринг хода,
   «jump to latest», `aria-busy`.
2. `message`, `bubble` — ходы user/assistant; убрать rounded, рамка 3 px.
3. `trace` + Base UI `Collapsible` — reasoning и tool-call строки
   (running / done / error); `tool` — карточка вызова: input, output,
   error, approval.
4. `item` + `button` — `Confirmation`; `hover-card` + `sources` /
   `inline-citation` — цитаты (на мобильном tap → `Popover`/sheet).
5. `input-group` + `attachment` — `PromptInput`, Enter/Shift+Enter,
   safe-area.
6. `suggestion`, `empty`, `spinner`, `shimmer` — стартовые промпты,
   пустое состояние, ожидание.
7. `button` + `toast` — stop / retry / error.

### Что пишем сами

- `AgentProvider` на `useReducer` + SSE-парсер `text/event-stream`
  (`text-delta`, `reasoning-delta`, `tool-call`, `approval`, `done`, `error`).
- Маппинг `tool name → React card`; product/order card и cart actions — наши.
- Stop/retry, optimistic user message, восстановление после обрыва,
  fallback-провайдер LLM, телеметрия, i18n.
- Persistence и история — Fastify + PostgreSQL, не localStorage.

### Layout

- `≥1024`: правая панель 400–480 px, `border-l-[3px]`, sticky composer,
  полная высота; каталог/карточка/заказ не перекрываются.
- `<1024`: Base UI `Drawer` (bottom sheet, `h-[85dvh]`), drag handle,
  focus trap, Esc, возврат фокуса на триггер; тот же `<AgentSurface>`,
  меняется только оболочка.
- Один код: `AgentSurface` + `AgentPanel` / `AgentSheet`; входы передают
  контекст (productId, orderId) в provider.

### Base UI primitives

`Dialog`/`Drawer` — мобильный sheet; `Popover` — цитата на мобильном;
`Collapsible` — reasoning/tool; `Tooltip` — цитата на десктопе;
`Toast` — ошибки; `ScrollArea` не ставить внутрь MessageScroller
(двойной скролл). `Tabs` — источники, если их больше трёх.

### Темизация и a11y

- Не импортировать дефолтные токены shadcn: `--background` → paper,
  `--foreground` → ink, `--radius: 0`, рамки 3 px, тени только у форм.
- `role="log"`, `aria-relevant="additions"`, `aria-busy` на стриме;
  `aria-live="polite"` — только для статуса/ошибки, не для токенов.
- Все кнопки с `aria-label`, тач-зоны ≥44 px, видимый focus-ring,
  Enter/Shift+Enter, Esc закрывает sheet, reduced motion; Storybook:
  idle, streaming, tool running, tool error, approval, citation, empty,
  error/fallback; Playwright 320/768/1024/1440, light/dark, axe 0.

### Порядок

Phase 1 — MessageScroller + Message + Bubble + PromptInput + Trace/Tool.
Phase 2 — Confirmation, Sources/Inline Citation, Suggestion, ошибки;
Phase 3 — виртуализация (`react-virtuoso`) и история тредов.

## Риски и лицензии

- **Миграция shadcn AI Elements** идёт сейчас: старый `ai-elements`
  deprecated в конце 11.2026. Фиксировать source commit в шапке каждого
  скопированного файла и сверять раз в квартал.
- `@shadcn/react` 0.3.1 — 0.x, но 56 KB и 0 зависимостей; пинить точно.
- assistant-ui тянет `radix-ui` + `zustand`; сосуществование с Base UI
  удваивает floating-ui/focus-код.
- CopilotKit: docs описывают v2, а `latest` — 1.90.2; расхождение
  версий и runtime-lock. Не закладывать в архитектуру.
- Лицензии: MIT/Apache-2.0 — ок; MPL-2.0 (nlux) — избегать; legacy
  Vercel repo — NOASSERTION. Markdown — только `rehype-sanitize`/
  `rehype-harden`, без `rehype-raw` без санитайза; ссылки — allowlist.
- i18n: строки в компонентах английские, переводить через i18next; RTL —
  логические свойства (`ms-*`, `me-*`). Промпт-инъекции в цитатах и
  описаниях — данные, не инструкции; tool-вызовы — только allowlist.

## Источники (проверено 2026-11-29)

1. shadcn AI Elements — https://ui.shadcn.com/docs/ai-elements
2. Message Scroller — https://ui.shadcn.com/docs/components/base/message-scroller
3. Confirmation — https://ui.shadcn.com/docs/ai-elements/base/confirmation
4. Prompt Input — https://ui.shadcn.com/docs/ai-elements/base/prompt-input
5. Vercel AI Elements (deprecation banner) — https://ai-sdk.dev/elements
6. assistant-ui: Base UI — https://www.assistant-ui.com/docs/guides/base-ui
7. assistant-ui: styling — https://www.assistant-ui.com/docs/guides/styling
8. assistant-ui: Thread — https://www.assistant-ui.com/docs/primitives/thread
9. CopilotKit quickstart — https://docs.copilotkit.ai/mastra/quickstart
10. Prompt Kit install — https://www.prompt-kit.com/docs/installation
11. Streamdown — https://streamdown.ai/docs
12. npm registry, Bundlephobia, GitHub API — версии, лицензии, размеры.
