# Quiz Factory — API Documentation

**Версия:** 1.0.0  
**Base URL:** `http://localhost:3000/api`  
**Дата:** 17 декабря 2026

---

## 📋 Оглавление

- [Аутентификация](#аутентификация)
- [Topics API](#topics-api)
- [Quizzes API](#quizzes-api)
- [Questions API](#questions-api)
- [Answers API](#answers-api)
- [Attempts API](#attempts-api)
- [Коды ошибок](#коды-ошибок)
- [Примеры использования](#примеры-использования)

---

## Аутентификация

**Текущая версия:** Аутентификация не требуется (MVP)

**Планируется:** JWT токены для авторизованных пользователей

---

## Topics API

### Получить все темы

```http
GET /api/topics
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "title": "String",
      "description": "String",
      "popularity": 100,
      "popularitySource": "HackerNews",
      "createdAt": "2026-12-17T16:12:14.470Z"
    }
  ]
}
```

**Коды ответа:**
- `200` — Успешно
- `500` — Ошибка сервера

---

## Quizzes API

### Получить все квизы

```http
GET /api/quizzes
GET /api/quizzes?topicId=uuid
```

**Query параметры:**
- `topicId` (optional) — Фильтр по теме

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "title": "Quiz title",
      "description": "Quiz description",
      "mechanic": "multiple_choice",
      "status": "ready",
      "topicId": "uuid",
      "createdAt": "2026-12-17T16:12:14.470Z",
      "topic": {
        "id": "uuid",
        "title": "Topic title"
      },
      "questions": [...],
      "attempts": [
        {
          "id": "uuid",
          "score": 15,
          "totalQuestions": 20,
          "completedAt": "2026-12-17T16:12:14.470Z"
        }
      ],
      "_count": {
        "questions": 5,
        "attempts": 3
      }
    }
  ]
}
```

**Коды ответа:**
- `200` — Успешно
- `500` — Ошибка сервера

---

### Получить один квиз

```http
GET /api/quizzes/:id
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "title": "Quiz title",
    "description": "Quiz description",
    "mechanic": "image_guess",
    "status": "ready",
    "questions": [
      {
        "id": "uuid",
        "text": "Question text",
        "imageUrl": "/image.jpg",
        "difficulty": 3,
        "order": 0,
        "answers": [
          {
            "id": "uuid",
            "text": "Answer text",
            "isCorrect": true,
            "imageUrl": "/answer_image.jpg",
            "order": 0
          }
        ],
        "source": {
          "url": "https://example.com",
          "title": "Source title"
        }
      }
    ]
  }
}
```

**Коды ответа:**
- `200` — Успешно
- `404` — Квиз не найден
- `500` — Ошибка сервера

---

### Создать квизы по теме

```http
POST /api/quizzes/generate
```

**Request Body:**
```json
{
  "topicId": "uuid"
}
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "title": "Generated quiz",
      "mechanic": "multiple_choice",
      "status": "draft",
      "questions": [...]
    }
  ]
}
```

**Процесс:**
1. AI генерирует 5 квизов (10-30 сек)
2. Квизы сохраняются в БД
3. Для `image_guess` автоматически загружаются изображения
4. Возвращаются созданные квизы

**Коды ответа:**
- `200` — Успешно создано
- `400` — Неверный topicId
- `404` — Тема не найдена
- `500` — Ошибка генерации

**Возможные ошибки:**
```json
{
  "success": false,
  "error": "Topic ID is required"
}
```

```json
{
  "success": false,
  "error": "Invalid AI response format: ..."
}
```

---

### Обновить квиз

```http
PATCH /api/quizzes/:id
```

**Request Body:**
```json
{
  "title": "New title",
  "description": "New description",
  "status": "ready"
}
```

**Валидация:** Нет (будет добавлена)

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "title": "New title",
    ...
  }
}
```

**Коды ответа:**
- `200` — Успешно обновлено
- `404` — Квиз не найден
- `500` — Ошибка сервера

---

## Questions API

### Обновить вопрос

```http
PATCH /api/questions/:id
```

**Request Body:**
```json
{
  "text": "Updated question text",
  "difficulty": 3,
  "imageUrl": "/new_image.jpg"
}
```

**Валидация:**
- `text`: string, min 1 char, max 1000 chars
- `difficulty`: integer, 1-5
- `imageUrl`: valid URL or null

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "text": "Updated question text",
    "difficulty": 3,
    "imageUrl": "/new_image.jpg",
    "answers": [...],
    "source": {...}
  }
}
```

**Ошибки валидации:**
```json
{
  "success": false,
  "error": "Invalid input data",
  "details": [
    {
      "path": ["text"],
      "message": "Question text cannot be empty"
    }
  ]
}
```

**Коды ответа:**
- `200` — Успешно
- `400` — Ошибка валидации
- `404` — Вопрос не найден
- `500` — Ошибка сервера

---

## Answers API

### Обновить ответ

```http
PATCH /api/answers/:id
```

**Request Body:**
```json
{
  "text": "Updated answer text",
  "isCorrect": true,
  "imageUrl": "/answer_image.jpg"
}
```

**Валидация:**
- `text`: string, min 1 char, max 500 chars
- `isCorrect`: boolean
- `imageUrl`: valid URL or null

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "text": "Updated answer text",
    "isCorrect": true,
    "imageUrl": "/answer_image.jpg"
  }
}
```

**Коды ответа:**
- `200` — Успешно
- `400` — Ошибка валидации
- `404` — Ответ не найден
- `500` — Ошибка сервера

---

## Attempts API

### Сохранить попытку прохождения

```http
POST /api/attempts
```

**Request Body:**
```json
{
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
```

**Валидация:**
- `quizId`: uuid string
- `score`: integer, >= 0
- `totalQuestions`: integer, >= 1
- `userAnswers`: array, min 1 item
  - `questionId`: uuid string
  - `answerId`: uuid string
  - `isCorrect`: boolean
  - `timeSpent`: integer, >= 0 (миллисекунды)

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "quizId": "uuid",
    "score": 15,
    "totalQuestions": 20,
    "startedAt": "2026-12-17T16:10:00.000Z",
    "completedAt": "2026-12-17T16:12:14.470Z",
    "userAnswers": [...]
  }
}
```

**Автоматически:**
После сохранения попытки автоматически срабатывает адаптация сложности:
- Если успешность > 70% → сложность вопросов увеличивается
- Если успешность < 50% → сложность уменьшается

**Коды ответа:**
- `200` — Успешно сохранено
- `400` — Ошибка валидации
- `500` — Ошибка сервера

---

### Получить историю попыток

```http
GET /api/attempts
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "quizId": "uuid",
      "score": 15,
      "totalQuestions": 20,
      "startedAt": "2026-12-17T16:10:00.000Z",
      "completedAt": "2026-12-17T16:12:14.470Z",
      "quiz": {
        "title": "Quiz title",
        "mechanic": "multiple_choice"
      },
      "userAnswers": [...]
    }
  ]
}
```

**Лимит:** Последние 50 попыток

**Коды ответа:**
- `200` — Успешно
- `500` — Ошибка сервера

---

## Коды ошибок

| Код | Описание |
|-----|----------|
| `200` | Успешный запрос |
| `400` | Неверные входные данные (ошибка валидации) |
| `404` | Ресурс не найден |
| `500` | Внутренняя ошибка сервера |

**Формат ошибок:**

```json
{
  "success": false,
  "error": "Error message"
}
```

**С деталями валидации:**
```json
{
  "success": false,
  "error": "Invalid input data",
  "details": [
    {
      "path": ["field"],
      "message": "Validation error message"
    }
  ]
}
```

---

## Примеры использования

### Полный цикл создания и прохождения квиза

```bash
# 1. Загрузить темы
curl http://localhost:3000/api/topics

# 2. Создать квизы по теме (замените TOPIC_ID)
curl -X POST http://localhost:3000/api/quizzes/generate \
  -H "Content-Type: application/json" \
  -d '{"topicId":"TOPIC_ID"}'

# 3. Получить список квизов
curl http://localhost:3000/api/quizzes

# 4. Получить конкретный квиз (замените QUIZ_ID)
curl http://localhost:3000/api/quizzes/QUIZ_ID

# 5. Пройти квиз (сохранить попытку)
curl -X POST http://localhost:3000/api/attempts \
  -H "Content-Type: application/json" \
  -d '{
    "quizId": "QUIZ_ID",
    "score": 4,
    "totalQuestions": 5,
    "userAnswers": [
      {
        "questionId": "QUESTION_ID",
        "answerId": "ANSWER_ID",
        "isCorrect": true,
        "timeSpent": 5000
      }
    ]
  }'

# 6. Посмотреть историю
curl http://localhost:3000/api/attempts
```

### Редактирование квиза

```bash
# 1. Обновить название квиза
curl -X PATCH http://localhost:3000/api/quizzes/QUIZ_ID \
  -H "Content-Type: application/json" \
  -d '{"title":"New Quiz Title","status":"ready"}'

# 2. Обновить текст вопроса
curl -X PATCH http://localhost:3000/api/questions/QUESTION_ID \
  -H "Content-Type: application/json" \
  -d '{"text":"What is the capital of France?","difficulty":2}'

# 3. Обновить ответ
curl -X PATCH http://localhost:3000/api/answers/ANSWER_ID \
  -H "Content-Type: application/json" \
  -d '{"text":"Paris","isCorrect":true}'
```

---

## Rate Limits

**Внутренние (AI):**
- Groq API: 30 requests/minute
- Unsplash API: 50 requests/hour

**API Endpoints:**
Текущая версия: без ограничений (локальная разработка)

**Планируется:**
- 100 requests/minute для анонимных пользователей
- 1000 requests/minute для авторизованных

---

## Версионирование

**Текущая версия:** v1 (без префикса в URL)

**Планируется:** `/api/v2/` для следующей версии

---

## Webhook (планируется)

Уведомления о событиях:
- `quiz.created` — Квиз создан
- `quiz.completed` — Квиз завершён
- `difficulty.adjusted` — Сложность изменена

---

## GraphQL API (планируется)

Альтернатива REST API с:
- Гибкими запросами
- Подписками на события
- Единая точка входа

---

## SDK (планируется)

Официальные SDK для:
- JavaScript/TypeScript
- Python
- Go

---

**Последнее обновление:** 17 декабря 2026, 16:15 UTC  
**Версия API:** 1.0.0  
**Статус:** ✅ Production Ready
