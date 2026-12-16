# Фронтенд и архитектура FSD / Frontend FSD Architecture

Клиентская часть Wordframe написана на **React 19 + TypeScript + Vite 6** с использованием методологии **Feature-Sliced Design (FSD)** и **CSS Modules** (`*.module.css`).

---

## Слои FSD и правила импортов / FSD Layers & Import Rules

Строгое правило зависимостей (сверху вниз):

```
app  -->  pages  -->  widgets  -->  features  -->  entities  -->  shared
```

Нижележащий слой **никогда** не импортирует вышележащий. Слайсы внутри одного слоя не импортируют друг друга напрямую.

| Слой | Путь | Назначение |
| --- | --- | --- |
| `app` | `frontend/src/app/` | Корневой `App.tsx`, провайдеры контекста (`AuthProvider`, `ContentProvider`, `AppStateProvider`, `AiProvider`, `GlossProvider`, `NoticeProvider`), глобальные стили и `tokens.css` |
| `pages` | `frontend/src/pages/` | Страницы вкладок: `practice`, `dictionary`, `grammar`, `thinking`, `stats`, `settings` |
| `widgets` | `frontend/src/widgets/` | Крупные композитные блоки: `header`, `hero`, `daily-review-banner`, `training-setup`, `generation-status`, `dictionary-list`, `grammar-viewer`, `thinking-studio`, `stats-dashboard` |
| `features` | `frontend/src/features/` | Бизнес-сценарии: `auth`, `exercise-translation`, `exercise-gap`, `exercise-flash`, `exercise-listen`, `card-report`, `theme-switcher`, `ai-settings`, `ai-quota`, `progress-backup`, `thinking-en2en`, `thinking-situation`, `thinking-frame` |
| `entities` | `frontend/src/entities/` | Доменные сущности и представления: `word`, `grammar`, `thinking`, `user` |
| `shared` | `frontend/src/shared/` | Типы (`shared/types`), API-клиент (`shared/api/client.ts`), чистые утилиты (`assessment.ts`, `phrasal.ts`, `dates.ts`, `normalize.ts`, `speech.ts`, `theme.ts`, `escape.ts`), базовый UI (`Icon.tsx`, `Button.module.css`, `Panel.module.css`, `Notice.tsx`) |

---

## CSS Modules и темизация / CSS Modules & Theming

- Все компоненты, виджеты, фичи и страницы используют изолированные стили `*.module.css`.
- Палитра и семантические переменные заданы в `frontend/src/app/styles/tokens.css` для **6 тем**:
  - Светлые (`data-theme-mode="light"`): `light`, `sepia`
  - Тёмные (`data-theme-mode="dark"`): `dark`, `midnight`, `ocean`, `amethyst`
- Для правил, зависящих от тёмного режима внутри CSS Modules, используется `:global(html[data-theme-mode="dark"]) .localClass`.
- В `index.html` встроен предзагрузочный inline-скрипт, который выставляет `data-theme`, `data-theme-mode` и акцент из `localStorage` до первого рендера, исключая мигание темы.

---

## Провайдеры состояния / State Providers

- `AuthProvider` — состояние сессии (`/api/account/me`), вход/регистрация/выход.
- `ContentProvider` — загрузка и кэширование `/api/content/bootstrap` (слова, глоссы, дистракторы, грамматика, данные Thinking Studio).
- `AppStateProvider` — локальный прогресс (`localStorage`), отложенная (debounced) синхронизация с `/api/account/progress`, разрешение конфликтов при входе на новом устройстве.
- `AiProvider` — статус настроек ИИ, квоты и сгенерированных карточек.
- `GlossProvider` — позиционирование всплывающего тултипа с переводом слова (`.gloss-bubble`).
- `NoticeProvider` — очередь уведомлений об ошибках и успешных действиях.
