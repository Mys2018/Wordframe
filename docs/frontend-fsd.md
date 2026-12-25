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
| `features` | `frontend/src/features/` | Бизнес-сценарии: `auth`, `exercise-translation`, `exercise-gap`, `exercise-flash`, `exercise-listen`, `card-report`, `theme-switcher`, `speech-settings`, `ai-settings`, `ai-quota`, `progress-backup`, `thinking-en2en`, `thinking-situation`, `thinking-frame` |
| `entities` | `frontend/src/entities/` | Доменные сущности, контексты и представления: `word`, `grammar`, `thinking`, `user`, `gamification`, `session` (`AuthProvider`, `ContentProvider`, `AppStateProvider`, `AiProvider` реализованы в `entities/session` и реэкспортируются через `app/providers`) |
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

---

## Геймификация (`entities/gamification`)

Логика опыта, рангов, квестов и достижений вынесена в чистые функции в `frontend/src/entities/gamification/index.ts` (покрыта unit-тестами):

- **Начисление XP:**
  - Верный ответ в тренажёре: `10 + min(10, max(0, combo - 1) * 2)` (от 10 до 20 XP в зависимости от серии комбо).
  - Карточка в Thinking Studio: `15 + clamp(score, 0, 5) * 2` (или `12 XP`, если числовая оценка не передана).
  - Выполнение дневной цели: бонус `+30 XP` один раз в день (`DAILY_GOAL_BONUS_XP`).
  - Пропуск карточки комбо не сбрасывает и XP не начисляет; ошибка обнуляет `combo`.
- **Ранги (`RANKS`):** 10 базовых уровней от **«Новичок»** (0 XP) до **«Носитель духа»** (6500 XP). После 6500 XP каждые 2000 XP дают дополнительный уровень.
- **Ежедневные квесты (`evaluateDailyQuests`):** 3 квеста — дневная норма (`dailyGoal`: 10 / 20 / 30 / 50), точная серия из 5 верных ответов подряд и 1 разминка в Thinking Studio.
- **Достижения (`ACHIEVEMENTS`):** 10 достижений (`first-step`, `century`, `sharp-mind`, `unstoppable`, `streak-3`, `streak-7`, `collector`, `author`, `thinker`, `master-25`).

---

## Собственные карточки (`customCards`)

- Пользователь может хранить до **300** собственных карточек в `AppState.customCards`.
- Добавление доступно в «Моём словаре» (`widgets/dictionary-list`): вручную или через ИИ-генерацию (`POST /api/generate` с `kind: "custom-card"`).
- Собственные карточки синхронизируются в облачном прогрессе (`users.progress`), участвуют в поиске по словарю и доступны в тренировках.

---

## Настройки озвучки (`features/speech-settings` и `shared/lib/speech.ts`)

Компонент `SpeechSettings` (на странице настроек) управляет параметрами синтеза речи Web Speech API:
- `speechAccent`: `'en-US'` (американский, по умолчанию) или `'en-GB'` (британский).
- `speechRate`: `0.68` (0.75× медленно), `0.9` (1× обычно, по умолчанию) или `1.1` (1.1× быстрее).
- Кнопка «Проверить голос» воспроизводит тестовую фразу с текущими настройками.
