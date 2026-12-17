<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

---

# Quiz Factory — AI Agents Documentation

**Версия:** 1.0.0  
**Дата:** 17 декабря 2026

---

## 📋 Обзор AI-компонентов

Quiz Factory использует несколько AI-агентов для автоматизации создания образовательных викторин.

---

## 🤖 Основные AI-агенты

### 1. Quiz Generator Agent

**Расположение:** `lib/services/quiz-generator.ts`  
**Модель:** Groq (openai/gpt-oss-120b)  
**Назначение:** Генерация 5 типов квизов

**Механики:**
- Multiple Choice (выбор из 4 вариантов)
- True/False (правда/ложь)
- Image Guess (угадай по картинке)
- Fill in the Blank (заполни пропуск)
- Ranking (расположи по порядку)

**Параметры:**
- Temperature: 0.7
- Max tokens: 4000
- Rate limit: 30 req/min

**Валидация:** Zod схемы для проверки структуры AI-ответа

---

### 2. Image Fetcher Agent

**Расположение:** `lib/services/unsplash.ts`  
**API:** Unsplash  
**Назначение:** Автоматическая загрузка изображений для квизов "По картинке"

**Возможности:**
- Поиск изображений по текстовому запросу
- Загрузка в `/public`
- Rate limiting (1 req/sec)
- Graceful degradation

**Rate limits:** 50 requests/hour (Free tier)

---

### 3. Adaptive Difficulty Agent

**Расположение:** `app/api/attempts/route.ts`  
**Функция:** `adaptDifficulty()`  
**Назначение:** Автоматическая корректировка сложности вопросов

**Алгоритм:**
- Если успешность > 70% → увеличить сложность
- Если успешность < 50% → уменьшить сложность
- Диапазон: 1-5

**Параметры:**
- `successRateTarget`: 0.7 (70%)
- `difficultyWeight`: 1.0
- `minDifficulty`: 1
- `maxDifficulty`: 5

---

### 4. Trending Topics Agent

**Расположение:** `lib/services/trending.ts`  
**API:** HackerNews  
**Назначение:** Получение популярных тем

**Возможности:**
- Загрузка топ-10 статей
- Парсинг метаданных
- Формирование темы для AI

---

## 🔄 AI Workflow

```
User → Load Topics
  ↓
HackerNews API → Top 10 stories
  ↓
User → Select Topic
  ↓
Quiz Generator AI → 5 quizzes
  ↓
Database → Save quizzes
  ↓
Image Fetcher AI → Download images (if image_guess)
  ↓
User → Play quiz
  ↓
Adaptive AI → Adjust difficulty
  ↓
Database → Save results
```

---

## 🔐 Безопасность

**Защита от Prompt Injection:**
- Валидация входных данных (Zod)
- Парсинг только JSON из ответа
- Проверка структуры ответа

**Защита API ключей:**
- Хранятся в `.env`
- Не попадают в логи
- Не передаются на фронтенд

---

## 📊 Мониторинг

**Логирование:** `lib/utils/logger.ts`

Метрики:
- Время генерации
- Успешные/неудачные запросы
- Rate limit hits
- Ошибки валидации

---

## 🛠️ Расширение возможностей

### Добавление новой механики квиза

1. Обновить prompt в `quiz-generator.ts`
2. Добавить в Zod схему валидации
3. Обновить UI для нового типа

### Добавление нового источника тем

1. Создать новый сервис (например, `reddit.ts`)
2. Добавить в API `/api/topics`
3. Комбинировать с существующими источниками

---

## 📚 API Сервисов

**Groq API:** https://console.groq.com/docs  
**Unsplash API:** https://unsplash.com/documentation  
**HackerNews API:** https://github.com/HackerNews/API

---

**Последнее обновление:** 17 декабря 2026  
**Статус:** ✅ Production Ready
