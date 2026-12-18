# Quiz Factory — Фабрика Опросников

**Версия:** 1.0.0  
**Дата обновления:** 18 декабря 2026  
**Статус:** Production Ready ✅

Инструмент для автоматического создания интерактивных викторин на основе популярных тем из интернета с использованием AI.

---

## 🎯 Основные возможности

- 🤖 **AI-генерация квизов** — автоматическое создание 5 типов викторин по любой теме
- 🖼️ **Поддержка изображений** — автоматическая загрузка из Unsplash для квизов "По картинке"
- 🎯 **Drag-and-Drop интерфейс** — интуитивное перетаскивание ответов для квизов "Расположи по порядку"
- 📊 **Адаптивная сложность** — автоматическая корректировка на основе результатов игроков
- ✏️ **Редактор квизов** — полнофункциональный интерфейс для редактирования
- 🎮 **Игровой режим** — красивый интерфейс прохождения с результатами
- 📈 **Статистика** — отслеживание попыток и результатов на главной странице

---

## 🚀 Быстрый старт

### Требования

- **Node.js** 18+
- **PostgreSQL** 13+
- **Docker** (опционально, для PostgreSQL)

### Установка

```bash
# 1. Клонируйте репозиторий
git clone <repository-url>
cd quiz-factory

# 2. Установите зависимости
npm install

# 3. Настройте переменные окружения
cp .env.example .env
```

Отредактируйте `.env`:
```env
DATABASE_URL="postgresql://postgres:root@localhost:5432/quiz_factory"
GROQ_API_KEY="your-groq-api-key"
UNSPLASH_ACCESS_KEY="your-unsplash-key"
```

**Получение API ключей:**
- **Groq API**: https://console.groq.com (бесплатно, 30 req/min)
- **Unsplash API**: https://unsplash.com/developers (бесплатно, 50 req/hour)

```bash
# 4. Инициализируйте базу данных
npx prisma contract emit
npx prisma db push

# 5. ⚠️ ВАЖНО: Инициализируйте изображения для квизов "По картинке"
npm run init:images

# 6. Запустите приложение
npm run dev
```

Приложение будет доступно на **http://localhost:3000**

---

## 📖 Как использовать

### 1. Загрузите трендовые темы

На главной странице нажмите **"Загрузить"** в разделе "Трендовые темы".
Темы автоматически загрузятся из HackerNews API.

### 2. Создайте квизы

Выберите интересную тему и нажмите **"Создать квизы"**.
AI сгенерирует 5 различных квизов:
- 📝 Выбор ответа (Multiple Choice)
- ✅ Правда/Ложь (True/False)
- 🖼️ По картинке (Image Guess) — с автоматическими изображениями
- ✍️ Заполни пропуск (Fill in the Blank)
- 📊 Расположи по порядку (Ranking) — **с drag-and-drop интерфейсом**

### 3. Играйте или редактируйте

- **Пройти** — начать прохождение квиза
- **Редактировать** — открыть редактор для изменения вопросов

### 4. Смотрите результаты

После прохождения квиза результат отобразится на главной странице:
- 🏆 Процент правильных ответов
- 📊 Соотношение (например, 17/20)
- 🔄 Кнопка "Пройти заново"

---

## 🏗️ Архитектура

### Технологический стек

**Frontend:**
- Next.js 16.5.3 (App Router)
- React 19.3.1
- TypeScript 5.x
- Tailwind CSS 4.3.3
- Lucide React (иконки)

**Backend:**
- Next.js API Routes
- Prisma 6.0.1 (ORM)
- PostgreSQL (база данных)
- Zod (валидация)

**AI & Services:**
- Groq API (LLaMA 3.3 70B)
- Unsplash API (изображения)
- HackerNews API (трендовые темы)

### Структура базы данных

```
┌─────────────┐
│   Topic     │──┐
└─────────────┘  │
                 │
┌─────────────┐  │  ┌─────────────┐
│   Source    │←─┼──│    Quiz     │
└─────────────┘  │  └─────────────┘
       │         │         │
       ↓         │         │
┌─────────────┐  │         │
│  Question   │←─┘         │
└─────────────┘            │
       │                   │
       ↓                   │
┌─────────────┐            │
│   Answer    │            │
└─────────────┘            │
                           │
              ┌────────────┘
              ↓
┌─────────────────────┐
│   QuizAttempt       │
└─────────────────────┘
              │
              ↓
┌─────────────────────┐
│    UserAnswer       │
└─────────────────────┘

┌─────────────────────┐
│ AdaptationParams    │ (глобальные настройки)
└─────────────────────┘
```

---

## 🔄 Адаптивная система сложности

### Как работает

После каждой попытки прохождения квиза автоматически корректируется сложность вопросов:

1. Рассчитывается успешность: `score / totalQuestions`
2. Если успешность **> 70%** → сложность увеличивается
3. Если успешность **< 50%** → сложность уменьшается
4. Сложность изменяется в диапазоне **1-5**

### Параметры адаптации

Хранятся в таблице `AdaptationParams`:

| Параметр | Значение | Описание |
|----------|----------|----------|
| `difficultyWeight` | 1.0 | Вес изменения сложности |
| `successRateTarget` | 0.7 | Целевой процент (70%) |
| `minDifficulty` | 1 | Минимальная сложность |
| `maxDifficulty` | 5 | Максимальная сложность |

### Просмотр параметров

```bash
npx prisma studio
# Откройте таблицу AdaptationParams
```

---

## 🖼️ Система изображений

### Автоматическая загрузка

Квизы с механикой **"По картинке"** автоматически получают изображения:

1. **При генерации нового квиза** — изображения добавляются автоматически
2. **При инициализации** — команда `npm run init:images` исправляет существующие квизы

### Команды

```bash
# Инициализация изображений (после клонирования проекта)
npm run init:images

# Исправление конкретных квизов
npm run add-images

# Очистка placeholder URL
npm run clean-urls
```

### Как это работает

1. AI генерирует текст ответа (например, "Golden Gate Bridge")
2. Система автоматически ищет изображение в Unsplash API
3. Изображение загружается в `/public`
4. URL сохраняется в базе данных
5. Rate limiting: 1 запрос в секунду

**Лимиты Unsplash:**
- Бесплатный план: **50 запросов/час**
- Демо ключ: **50 запросов/час**

Подробнее: [INITIALIZATION.md](./INITIALIZATION.md)

---

## 📊 API Endpoints

### Topics (Темы)

```bash
# Загрузить трендовые темы из HackerNews
GET /api/topics

Response:
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "title": "Topic title",
      "description": "Description",
      "popularity": 100,
      "popularitySource": "HackerNews"
    }
  ]
}
```

### Quizzes (Квизы)

```bash
# Получить все квизы
GET /api/quizzes
GET /api/quizzes?topicId=uuid

# Получить один квиз
GET /api/quizzes/[id]

# Создать квизы по теме
POST /api/quizzes/generate
Body: { "topicId": "uuid" }

# Обновить квиз
PATCH /api/quizzes/[id]
Body: { "title": "New title", "status": "ready" }
```

### Questions & Answers

```bash
# Обновить вопрос
PATCH /api/questions/[id]
Body: { "text": "Question text", "difficulty": 3, "imageUrl": "/image.jpg" }

# Обновить ответ
PATCH /api/answers/[id]
Body: { "text": "Answer text", "isCorrect": true, "imageUrl": "/image.jpg" }
```

### Attempts (Попытки)

```bash
# Сохранить результат прохождения
POST /api/attempts
Body: {
  "quizId": "uuid",
  "score": 15,
  "totalQuestions": 20,
  "userAnswers": [
    {
      "questionId": "uuid",
      "answerId": "uuid",
      "isCorrect": true,
      "timeSpent": 5000
    }
  ]
}

# История прохождений
GET /api/attempts

Response:
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "quizId": "uuid",
      "score": 15,
      "totalQuestions": 20,
      "completedAt": "2026-12-17T16:12:14.470Z",
      "userAnswers": [...]
    }
  ]
}
```

---

## 🔒 Безопасность

### Реализованные меры

✅ **Валидация входных данных** — Zod схемы для всех API endpoints  
✅ **SQL Injection защита** — Prisma ORM с параметризованными запросами  
✅ **XSS защита** — валидация URL и экранирование HTML  
✅ **Rate Limiting** — 1 сек задержка между запросами к Unsplash  
✅ **Secure Logging** — логи без sensitive data в production  
✅ **Type Safety** — TypeScript для всех данных  

### Валидация

Все API endpoints валидируют входные данные:

```typescript
// Пример: валидация ответа
const answerUpdateSchema = z.object({
  text: z.string().min(1, 'Answer text cannot be empty').max(500),
  isCorrect: z.boolean(),
  imageUrl: z.string().url().nullable().optional(),
});
```

При ошибке валидации возвращается:
```json
{
  "success": false,
  "error": "Invalid input data",
  "details": [
    {
      "path": ["text"],
      "message": "Answer text cannot be empty"
    }
  ]
}
```

---

## 🧪 Тестирование

### Ручное тестирование

```bash
# 1. Загрузить темы
curl http://localhost:3000/api/topics

# 2. Создать квизы (замените TOPIC_ID)
curl -X POST http://localhost:3000/api/quizzes/generate \
  -H "Content-Type: application/json" \
  -d '{"topicId":"TOPIC_ID"}'

# 3. Получить квизы
curl http://localhost:3000/api/quizzes

# 4. Пройти квиз (замените QUIZ_ID)
curl -X POST http://localhost:3000/api/attempts \
  -H "Content-Type: application/json" \
  -d '{
    "quizId": "QUIZ_ID",
    "score": 4,
    "totalQuestions": 5,
    "userAnswers": [...]
  }'
```

### Проверка базы данных

```bash
# Запустить Prisma Studio
npx prisma studio

# Или через psql
docker exec -it postgres psql -U postgres -d quiz_factory
```

---

## 🛠️ Скрипты

| Команда | Описание |
|---------|----------|
| `npm run dev` | Запустить dev-сервер |
| `npm run build` | Собрать production build |
| `npm run start` | Запустить production сервер |
| `npm run lint` | Запустить ESLint |
| `npm run init:images` | **Инициализировать изображения для image_guess квизов** |
| `npm run add-images` | Добавить изображения к конкретному квизу |
| `npm run clean-urls` | Очистить placeholder URL из базы |
| `npm run fetch-images` | Загрузить изображения из Unsplash |

---

## 📁 Структура проекта

```
quiz-factory/
├── app/                          # Next.js App Router
│   ├── page.tsx                  # Главная страница
│   ├── editor/                   # Редактор квизов
│   │   └── page.tsx
│   ├── play/                     # Игровой режим
│   │   └── page.tsx
│   └── api/                      # API Routes
│       ├── topics/
│       ├── quizzes/
│       ├── questions/
│       ├── answers/
│       └── attempts/
├── lib/                          # Утилиты и сервисы
│   ├── prisma.ts                 # Prisma client
│   ├── services/                 # Внешние сервисы
│   │   ├── quiz-generator.ts    # AI генерация
│   │   ├── unsplash.ts          # Unsplash API
│   │   └── trending.ts          # HackerNews API
│   ├── utils/                    # Утилиты
│   │   └── logger.ts            # Система логирования
│   └── validation/               # Zod схемы
│       └── schemas.ts
├── prisma/                       # Prisma схемы
│   └── schema.prisma
├── scripts/                      # Скрипты инициализации
│   ├── init-image-guess.ts      # Инициализация изображений
│   ├── add-images-to-quiz.ts
│   ├── clean-placeholder-urls.ts
│   └── fetch-unsplash-images.ts
├── public/                       # Статические файлы
│   └── *.jpg                     # Загруженные изображения
├── .env                          # Переменные окружения
├── .env.example                  # Пример конфигурации
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── README.md                     # Эта документация
├── INITIALIZATION.md             # Инициализация изображений
├── UNSPLASH.md                   # Работа с Unsplash API
└── AGENTS.md                     # Информация об AI агентах
```

---

## 🚧 Известные ограничения

1. **Генерация квизов**: требует GROQ_API_KEY, 10-30 сек на генерацию
2. **Темы**: только HackerNews (английский язык)
3. **Изображения**: лимит Unsplash 50 запросов/час
4. **Авторизация**: пока нет (все квизы общие)
5. **Локализация**: интерфейс только на русском

---

## 🎯 Roadmap

### ✅ Реализовано

- [x] AI-генерация 5 типов квизов
- [x] Редактор квизов
- [x] Игровой режим с таймером
- [x] Адаптивная система сложности
- [x] Поддержка изображений в ответах
- [x] Автоматическая загрузка изображений
- [x] Отображение результатов на главной странице
- [x] Валидация входных данных
- [x] Secure logging система

### 🔜 Планируется

- [ ] Авторизация пользователей
- [ ] Персональная история попыток
- [ ] Dashboard с аналитикой
- [ ] Экспорт квизов (JSON, PDF)
- [ ] Больше источников тем (Reddit, Twitter)
- [ ] Интеграция с DALL-E для генерации изображений
- [ ] Мультиязычность (i18n)
- [ ] Мобильное приложение

---

## 🤝 Вклад в проект

Проект создан как MVP и открыт для улучшений:

1. Fork репозитория
2. Создайте feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit изменения (`git commit -m 'Add some AmazingFeature'`)
4. Push в branch (`git push origin feature/AmazingFeature`)
5. Откройте Pull Request

---

## 📝 Лицензия

MIT License — свободное использование в коммерческих и некоммерческих целях.

---

## 🙏 Благодарности

Проект создан с помощью:
- **Claude AI** (Anthropic) — разработка архитектуры и кода
- **Groq** — бесплатный AI API для генерации
- **Unsplash** — бесплатные изображения
- **Prisma** — современный ORM для TypeScript
- **Vercel** — Next.js framework

---

## 📞 Поддержка

- **Документация**: см. файлы в корне проекта
- **Issues**: создайте issue в репозитории
- **Email**: support@quiz-factory.dev

---

**Создано:** Декабрь 2026  
**Версия:** 1.0.0  
**Последнее обновление:** 18 декабря 2026, 09:08 UTC  
**Статус:** ✅ Production Ready
