# Drag and Drop для квизов "Расположи по порядку"

**Дата:** 18 декабря 2026  
**Статус:** ✅ Реализовано

---

## 📋 Обзор

Квизы с механикой **"Ranking"** (Расположи по порядку) теперь используют интуитивный drag-and-drop интерфейс для перестановки ответов в правильном порядке.

---

## 🎮 Как это работает

### Пользовательский опыт

1. **Начальное состояние:**
   - Ответы отображаются в случайном порядке
   - Каждый ответ имеет иконку захвата (⋮⋮)
   - Порядковый номер отображается слева от текста

2. **Перетаскивание:**
   - Пользователь зажимает элемент мышью
   - Элемент подсвечивается и становится полупрозрачным
   - При наведении на другой элемент происходит перестановка
   - Номера автоматически обновляются

3. **Проверка:**
   - После нажатия "Следующий вопрос" проверяется правильность порядка
   - Порядок сравнивается с полем `order` в базе данных
   - Если порядок правильный → вопрос засчитывается

---

## 🔧 Техническая реализация

### Компоненты

**Файл:** `app/play/page.tsx`

**Добавленные состояния:**
```typescript
const [rankedAnswers, setRankedAnswers] = useState<Answer[]>([]);
const [draggedItem, setDraggedItem] = useState<number | null>(null);
```

**Обработчики drag-and-drop:**
```typescript
const handleDragStart = (index: number) => {
  setDraggedItem(index);
};

const handleDragOver = (e: React.DragEvent, index: number) => {
  e.preventDefault();
  if (draggedItem === null || draggedItem === index) return;

  const newAnswers = [...rankedAnswers];
  const draggedAnswer = newAnswers[draggedItem];
  newAnswers.splice(draggedItem, 1);
  newAnswers.splice(index, 0, draggedAnswer);

  setRankedAnswers(newAnswers);
  setDraggedItem(index);
};

const handleDragEnd = () => {
  setDraggedItem(null);
};
```

**Инициализация (перемешивание):**
```typescript
useEffect(() => {
  if (quiz && quiz.mechanic === 'ranking') {
    const currentQuestion = quiz.questions[currentQuestionIndex];
    // Shuffle answers for ranking questions
    const shuffled = [...currentQuestion.answers].sort(() => Math.random() - 0.5);
    setRankedAnswers(shuffled);
  }
}, [quiz, currentQuestionIndex]);
```

**Проверка правильности:**
```typescript
// Check if order is correct
const correctOrder = currentQuestion.answers
  .sort((a, b) => a.order - b.order)
  .map(a => a.id);
const userOrder = rankedAnswers.map(a => a.id);
const isCorrect = JSON.stringify(correctOrder) === JSON.stringify(userOrder);
```

---

## 🎨 UI/UX элементы

### Визуальное оформление

**Элемент для перетаскивания:**
```tsx
<div
  draggable
  onDragStart={() => handleDragStart(index)}
  onDragOver={(e) => handleDragOver(e, index)}
  onDragEnd={handleDragEnd}
  className={`flex items-center gap-3 p-4 bg-white border-2 rounded-lg cursor-move transition ${
    draggedItem === index
      ? 'border-indigo-600 shadow-lg opacity-50'
      : 'border-gray-200 hover:border-indigo-300'
  }`}
>
  <GripVertical className="w-5 h-5 text-gray-400" />
  <div className="flex items-center justify-center w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 font-semibold">
    {index + 1}
  </div>
  <span className="text-gray-900 flex-1">{answer.text}</span>
</div>
```

**Индикаторы:**
- 🟢 **GripVertical** (⋮⋮) — иконка захвата слева
- 🔵 **Порядковый номер** — круглый бадж с цифрой
- 🟣 **Hover эффект** — подсветка границы при наведении
- 🟠 **Drag эффект** — полупрозрачность и тень при перетаскивании

---

## 🗄️ Структура данных

### Таблица Answer

Для квизов типа "ranking" важны следующие поля:

```sql
CREATE TABLE "Answer" (
  id          TEXT PRIMARY KEY,
  questionId  TEXT NOT NULL,
  text        TEXT NOT NULL,
  isCorrect   BOOLEAN DEFAULT false, -- Для ranking всегда TRUE
  order       INTEGER NOT NULL,      -- 0, 1, 2, 3... (правильный порядок)
  ...
);
```

**Пример данных:**
```
| id   | text                               | order | isCorrect |
|------|------------------------------------|-------|-----------|
| a1   | Bill C-22 introduced               | 0     | true      |
| a2   | Public hearings held               | 1     | true      |
| a3   | Bill receives Royal Assent         | 2     | true      |
| a4   | Environmental report released      | 3     | true      |
| a5   | Student protests begin             | 4     | true      |
```

**Важно:** Все ответы в ranking вопросах имеют `isCorrect = true`, потому что правильность определяется **порядком**, а не выбором конкретного ответа.

---

## 📝 Примеры квизов

### Существующие "Ranking" квизы в базе

1. **"Chronology Challenge"** (5 вопросов)
   - Place these milestones in the correct order
   - Arrange the following policy changes chronologically
   - Sequence the key political actions
   - Order the public reactions
   - Sort these events chronologically

2. **"Rank the Reporting Steps"** (5 вопросов)
   - Различные сценарии упорядочивания

---

## 🧪 Тестирование

### Как протестировать

1. Запустите приложение:
   ```bash
   npm run dev
   ```

2. Откройте http://localhost:3000

3. Найдите квиз "Chronology Challenge" или "Rank the Reporting Steps"

4. Нажмите "Пройти"

5. **Проверьте:**
   - ✅ Ответы отображаются в случайном порядке
   - ✅ Элементы можно перетаскивать мышью
   - ✅ При перетаскивании элемент подсвечивается
   - ✅ Порядковые номера обновляются после перестановки
   - ✅ Кнопка "Следующий вопрос" активна только когда есть ответы
   - ✅ Правильный порядок засчитывается
   - ✅ Неправильный порядок не засчитывается

### Тест-кейсы

**Кейс 1: Правильный порядок**
```
Начальный: [3, 1, 4, 2, 5]
Пользователь перетаскивает: [1, 2, 3, 4, 5]
Результат: ✅ Правильно
```

**Кейс 2: Неправильный порядок**
```
Начальный: [3, 1, 4, 2, 5]
Пользователь оставляет: [3, 1, 4, 2, 5]
Результат: ❌ Неправильно
```

**Кейс 3: Частично правильный**
```
Начальный: [3, 1, 4, 2, 5]
Пользователь перетаскивает: [1, 2, 4, 3, 5]
Результат: ❌ Неправильно (порядок должен быть точным)
```

---

## 🔄 Алгоритм работы

```mermaid
sequenceDiagram
    participant User
    participant UI
    participant State
    participant API

    User->>UI: Загрузить квиз
    UI->>API: GET /api/quizzes/:id
    API->>UI: Вернуть квиз с вопросами
    UI->>State: Перемешать ответы (shuffle)
    State->>UI: Отобразить в случайном порядке

    User->>UI: Перетащить элемент
    UI->>State: Обновить rankedAnswers
    State->>UI: Перерисовать с новым порядком

    User->>UI: Нажать "Следующий вопрос"
    UI->>State: Проверить порядок
    State->>UI: isCorrect = (userOrder === correctOrder)
    UI->>API: POST /api/attempts
    API->>UI: Сохранить результат
```

---

## 🚀 Возможные улучшения

### Будущие фичи

1. **Touch поддержка** — drag-and-drop на мобильных устройствах
2. **Анимация перестановки** — плавный переход элементов
3. **Подсказки** — индикатор правильности в реальном времени (опционально)
4. **Звуковые эффекты** — фидбек при перетаскивании
5. **Клавиатурная навигация** — доступность для людей с ограниченными возможностями

### Accessibility

**Текущее состояние:**
- ✅ Визуальная индикация перетаскивания
- ⚠️ Нет клавиатурной навигации (Tab + Enter)
- ⚠️ Нет ARIA атрибутов для screen readers

**TODO:**
- Добавить `role="listitem"` и `aria-grabbed`
- Поддержка клавиш стрелок для перемещения
- Анонсы для screen readers при перестановке

---

## 🐛 Известные ограничения

1. **Мобильные устройства:**
   - Drag-and-drop работает только на десктопе
   - На мобильных нужна touch-версия

2. **Браузеры:**
   - Работает в Chrome, Firefox, Safari, Edge
   - Старые версии IE не поддерживаются

3. **Производительность:**
   - Для списков >20 элементов может быть лаг
   - Текущие квизы имеют 4-5 элементов (оптимально)

---

## 📚 Дополнительные ресурсы

**Документация:**
- [HTML5 Drag and Drop API](https://developer.mozilla.org/en-US/docs/Web/API/HTML_Drag_and_Drop_API)
- [React DnD Best Practices](https://react-dnd.github.io/react-dnd/)

**Альтернативные библиотеки:**
- `@dnd-kit/core` — современная библиотека для React
- `react-beautiful-dnd` — популярная альтернатива от Atlassian
- `react-sortable-hoc` — высокоуровневые компоненты

Текущая реализация использует **нативный HTML5 Drag and Drop API** без внешних зависимостей.

---

**Последнее обновление:** 18 декабря 2026, 09:09 UTC  
**Статус:** ✅ Production Ready
