# Контент и компиляция словаря / Content & Vocabulary Pipeline

Учебные данные Wordframe хранятся в каталоге `services/content-service/data/` и отдаются сервисом `content-service` через `/api/content/bootstrap` (с `Cache-Control: public, max-age=300` и `ETag`), `/api/content/words`, `/api/content/grammar` и `/api/content/thinking`.

---

## Состав и объём датасета

| Файл | Назначение | Текущий объём |
| --- | --- | --- |
| `services/content-service/data/words.json` | Карточки слов (уровень, часть речи, контекстные предложения, перевод, варианты ответов, опциональная коллекция) | **1305** слов (`A1`: 164, `A2`: 242, `B1`: 243, `B2`: 241, `C1`: 171; из них **244** в коллекции `Casualties Unknown`) |
| `services/content-service/data/glosses.json` | Пословные русские глоссы для предложений (для всплывающих подсказок по клику) | Ключи — тексты английских предложений |
| `services/content-service/data/reverse-distractors.json` | Авторские дистракторы для режима RU → EN | Для карточек словаря |
| `services/content-service/data/grammar.json` | Грамматические темы: правила, примеры, упражнения и визуальные таймлайны (`topics`, `visuals`) | **25** тем |
| `services/content-service/data/thinking.json` | Карточки для Thinking Studio (`en2en`, `situations`, `frames`) | **148** карточек (`en2en`: 64, `situations`: 40, `frames`: 44) |

---

## Исходные файлы словаря

Исходные текстовые таблицы лежат в `services/content-service/vocabulary/`:
- `vocabulary-a1.txt` … `vocabulary-c1.txt` — расширение базового словаря по уровням CEFR.
- `vocabulary-casualties-unknown.txt`, `vocabulary-casualties-unknown-survival.txt`, `vocabulary-casualties-unknown-glosses.txt` — тематическая коллекция `Casualties Unknown` и её глоссы.

### Формат строки

Каждая строка исходного файла `vocabulary-<level>.txt` разделяется символом `|` на три части:

```text
partCode|annotated English sentence|Russian translation
```

- `partCode` — код части речи:
  | Код | Значение в JSON |
  | --- | --- |
  | `v` | `part: "verb"` |
  | `n` | `part: "noun"` |
  | `a` | `part: "adj"` |
  | `d` | `part: "adv"` |
  | `p` | `part: "verb", phrasal: true` |
  | `pr` | `part: "prep"` |
  | `c` | `part: "conj"` |
  | `dt` | `part: "det"` |
- `annotated English sentence` — английское предложение, где:
  - целевое слово и его перевод указываются в квадратных скобках: `[target=значение]`;
  - остальные слова могут иметь встроенную глоссу через `=`: `word=глосса` (частые служебные слова подставляются из словаря `common` внутри скрипта компиляции).
- `Russian translation` — естественный русский перевод всего предложения.

---

## Компиляция словаря

Скрипт [`services/content-service/scripts/compile-vocabulary.mjs`](../services/content-service/scripts/compile-vocabulary.mjs) парсит исходные `.txt` файлы, валидирует разметку и количество глосс, генерирует варианты ответов для фразовых глаголов и обновляет JSON-файлы в `services/content-service/data/`.

Запуск:

```bash
cd services/content-service
npm run compile-vocabulary
```

После перекомпиляции рекомендуется прогнать тесты `content-service` (`npm test`) и проверить валидность загруженного бандла.

---

## Аудит, проверка и генерация новых слов (`vocab-tool.mjs`)

Для системного расширения словаря по каждому уровню CEFR добавлен CLI-инструмент [`services/content-service/scripts/vocab-tool.mjs`](../services/content-service/scripts/vocab-tool.mjs):

```bash
cd services/content-service

# Матрица покрытия (уровень × часть речи), поиск дубликатов и битых глосс/опций
npm run vocab:audit

# Проверка файла с новыми строками перед добавлением в vocabulary-<level>.txt
npm run vocab:check -- --file=candidates.txt --level=B1

# Черновик новых строк с помощью ИИ (с исключением существующих слов и строгой валидацией)
PLUSVIBE_API_KEY=sk-pv-... npm run vocab:draft -- --level=C1 --part=adj --count=15 --topic="business, science"
# Добавить флаг --apply, чтобы сразу дописать проверенные строки в vocabulary-c1.txt
```

В исходных файлах `vocabulary-a1.txt` … `vocabulary-c1.txt` поддерживаются пустые строки и комментарии `#`. После добавления новых слов запустите `npm run compile-vocabulary && npm run vocab:audit && npm test`.
