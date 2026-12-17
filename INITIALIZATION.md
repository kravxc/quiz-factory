# Quiz Factory - Инициализация

## Проблема

При инициализации приложения не все квизы с тегом "По картинке" (mechanic: `image_guess`) имеют изображения в вариантах ответов.

## Решение

### Автоматическое исправление при запуске

Запустите скрипт инициализации **один раз** после клонирования проекта или после добавления новых данных:

```bash
npm run init:images
```

Этот скрипт:
- ✅ Найдёт все квизы с механикой `image_guess`
- ✅ Проверит наличие изображений у всех вариантов ответов
- ✅ Автоматически загрузит недостающие изображения из Unsplash
- ✅ Сохранит изображения в `/public`
- ✅ Обновит базу данных

### Результат выполнения

```
🚀 Starting image_guess quizzes initialization...
Found 12 image_guess quizzes
✅ Quiz "Spot the Right Logo" already has all images
✅ Quiz "Spot the Impact" already has all images
🔧 Fixing quiz "Picture This: C-22 Consequences" (20 images missing)
✅ Added: /q_a955aba0_qst1_ans1.jpg
...
✨ Initialization complete! Fixed 20 images across 12 quizzes
```

### Когда запускать

1. **После клонирования проекта** — первый раз
2. **После импорта данных** — если добавили квизы из дампа БД
3. **После генерации новых квизов** — если AI создал квизы без изображений (хотя теперь это происходит автоматически)

### Автоматическая генерация при создании

С последнего обновления новые квизы с механикой `image_guess` автоматически получают изображения при создании через API:

```
POST /api/quizzes/generate
```

Изображения добавляются автоматически после сохранения квиза в базу данных.

## Альтернативные команды

### Исправить только один квиз

```bash
npx tsx scripts/fix-image-guess-quizzes.ts
```

### Проверить статус

```typescript
npx tsx -e "
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

(async () => {
  const quizzes = await prisma.quiz.findMany({
    where: { mechanic: 'image_guess' },
    include: { questions: { include: { answers: true } } }
  });
  
  for (const quiz of quizzes) {
    const total = quiz.questions.reduce((sum, q) => sum + q.answers.length, 0);
    const withImages = quiz.questions.reduce(
      (sum, q) => sum + q.answers.filter(a => a.imageUrl).length, 0
    );
    console.log(\`\${quiz.title}: \${withImages}/\${total} images\`);
  }
  
  await prisma.\$disconnect();
})();
"
```

## Переменные окружения

Убедитесь, что в `.env` установлен `UNSPLASH_ACCESS_KEY`:

```env
UNSPLASH_ACCESS_KEY=your_unsplash_access_key_here
```

Без этого ключа изображения не будут загружаться.

## Ограничения

- **Rate limit**: 1 запрос в секунду к Unsplash API (встроенная задержка)
- **Quota**: Unsplash бесплатный план — 50 запросов/час
- **Fallback**: Если изображение не найдено, ответ остаётся без изображения (логируется warning)

## Troubleshooting

### Ошибка "UNSPLASH_ACCESS_KEY not configured"

Добавьте ключ в `.env` файл:

```bash
cp .env.example .env
# Отредактируйте .env и добавьте ваш ключ
```

### Ошибка "Failed to fetch Unsplash photos"

1. Проверьте интернет-соединение
2. Проверьте валидность ключа Unsplash
3. Проверьте квоту запросов (50/час на бесплатном плане)

### Некоторые изображения не загрузились

Это нормально. Если Unsplash не нашёл подходящее изображение для запроса, ответ остаётся без изображения. Можно:
1. Добавить изображение вручную через редактор
2. Изменить текст ответа на более описательный
3. Перезапустить скрипт — он пропустит уже загруженные изображения
