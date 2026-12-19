# Quiz Factory

AI-платформа для генерации образовательных квизов из трендовых тем. Загружает топ тем с HackerNews и создаёт 5 типов викторин через Groq API.

## Стек

TypeScript, Next.js 16 (App Router), Prisma 6, PostgreSQL, Groq AI (gpt-oss-120b), Unsplash API, Docker.

## Запуск

Нужен Docker.

```bash
docker compose up -d --build
```

Приложение: http://localhost:3000

Postgres снаружи доступен на `localhost:5432`. Приложение ходит в базу по внутренней сети compose.

При старте контейнер применяет миграции (`prisma migrate deploy`). База стартует пустой — темы и квизы создаются через UI.

Локально без Docker: скопируйте `.env.example` в `.env`, поднимите Postgres, затем `npm install`, `npx prisma migrate dev`, `npm run dev`.

## Переменные окружения

```env
DATABASE_URL="postgresql://user:password@localhost:5432/quiz_factory"
GROQ_API_KEY="gsk_..."           # https://console.groq.com
UNSPLASH_ACCESS_KEY="..."        # https://unsplash.com/developers
```

## Как работает

1. Нажмите **Загрузить** → система получает топ-10 тем с HackerNews API
2. Выберите тему → нажмите **Создать квизы**
3. AI генерирует 5 квизов разных типов за ~15 секунд
4. Редактируйте вопросы/ответы или сразу пройдите квиз
5. Результаты сохраняются с адаптивной корректировкой сложности

## Типы квизов

- **Multiple Choice** — выбор из 4 вариантов
- **True/False** — правда или ложь
- **Image Guess** — угадай по картинке (автозагрузка с Unsplash)
- **Fill in the Blank** — заполни пропуск
- **Ranking** — расположи по порядку (drag & drop)

## Архитектура

### AI Pipeline

```
HackerNews API → Top Stories → User Selection
  ↓
Groq API (gpt-oss-120b) → 5 Quizzes × 3 Questions
  ↓
Database (Prisma) → Save with validation
  ↓
Unsplash API → Download images for image_guess type
```

### Редактирование

Две страницы редактирования:

- `/edit?quizId=...` — фокус на одном квизе, большие карточки
- `/editor` — список всех квизов с быстрым переключением

Обе используют **Optimistic Updates**: UI обновляется мгновенно, API запрос в фоне. При ошибке — автоматический rollback.

Горячие клавиши:

- **Enter** — сохранить изменения
- **Escape** — отменить редактирование

### Adaptive Difficulty

Функция `adaptDifficulty()` в `/api/attempts`:

- Успешность > 70% → сложность +1
- Успешность < 50% → сложность -1
- Диапазон: 1-5

Работает per-quiz на основе последних 5 попыток.

### Защита от Prompt Injection

- Валидация через Zod схемы перед сохранением
- Парсинг только JSON из AI ответа
- `jsonrepair` для исправления невалидного JSON
- Проверка структуры: каждый ответ должен иметь `isCorrect: boolean`

## API Endpoints

**Quizzes:**

- `GET /api/quizzes` — список всех квизов
- `GET /api/quizzes/[id]` — один квиз с вопросами и ответами
- `POST /api/quizzes/generate` — генерация через AI (body: `{topicId}`)

**Topics:**

- `GET /api/topics` — загрузка с HackerNews

**Questions:**

- `PATCH /api/questions/[id]` — обновление текста вопроса

**Answers:**

- `PATCH /api/answers/[id]` — обновление текста или `isCorrect` флага

**Attempts:**

- `POST /api/attempts` — сохранение результата прохождения

## Rate Limits

- Groq API: 30 req/min (Free tier)
- Unsplash API: 50 req/hour (Free tier)
- HackerNews API: без ограничений

При превышении лимита генерация квизов выдаст ошибку. Повторите через минуту.

## Схема базы данных

```prisma
Topic ─┬─ sources[]
       └─ quizzes[] ─┬─ questions[] ─── answers[]
                      └─ attempts[] ─── userAnswers[]
```

- `Topic` — трендовая тема с HackerNews
- `Source` — статья-источник для генерации
- `Quiz` — сгенерированный квиз (mechanic: тип, status: draft/ready/published)
- `Question` — вопрос (difficulty: 1-5, imageUrl: для image_guess)
- `Answer` — вариант ответа (isCorrect, order)
- `Attempt` — попытка прохождения (score, completedAt)
- `UserAnswer` — ответ пользователя (timeSpent в мс)

## Почему так, а не иначе

- **Next.js 16 Turbopack** вместо Webpack: сборка в 3 раза быстрее
- **Prisma 6** вместо TypeORM: type-safe запросы и миграции из коробки
- **Groq** вместо OpenAI: в 10 раз быстрее при той же точности (open-source модель)
- **SPA без перезагрузок**: `router.push()` вместо `window.location.href`
- **Optimistic Updates**: UI обновляется до API запроса, не после
- **jsonrepair** в fallback: AI иногда отдаёт невалидный JSON с trailing commas — чиним автоматически
- **Автозагрузка изображений** для image_guess: без этого UI пришлось бы показывать пустые карточки
- **Adaptive difficulty**: квизы становятся интереснее после первого прохождения

## Мониторинг

Логи через Winston в `lib/utils/logger.ts`:

- Время генерации квизов
- API ошибки (Groq, Unsplash, HackerNews)
- Валидация AI ответов
- Rate limit hits

Уровни: `error`, `warn`, `info`. В продакшене остаются только `error` и `warn`.

## Расширение

### Добавить новую механику квиза

1. Обновить `quiz-generator.ts` prompt
2. Добавить в Zod схему валидации
3. Создать UI компонент в `app/play/page.tsx`
4. Добавить в `getMechanicLabel()` на главной

### Добавить источник тем (кроме HackerNews)

1. Создать сервис (например, `lib/services/reddit.ts`)
2. Добавить в API `/api/topics`
3. Комбинировать с HackerNews через `Promise.allSettled()`

### Сменить AI модель

В `lib/services/quiz-generator.ts` поменять:

```typescript
model: "openai/gpt-oss-120b"; // или другая из Groq каталога
temperature: 0.3; // 0.7 для креатива
```

Поддерживаемые модели: https://console.groq.com/docs/models

---

**Версия:** 1.0.0  
**Последнее обновление:** 19 декабря 2026
