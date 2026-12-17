# UNSPLASH API INTEGRATION

Автоматическая загрузка изображений из Unsplash для квизов.

## 🚀 Быстрый старт

### 1. Получите Unsplash API ключ (бесплатно)

1. Зарегистрируйтесь на **https://unsplash.com/developers**
2. Нажмите **"New Application"**
3. Примите условия использования
4. Заполните форму:
   - **Application name**: Quiz Factory
   - **Description**: Educational quiz application with auto-generated questions
5. Скопируйте **"Access Key"**

### 2. Добавьте ключ в `.env`

```bash
UNSPLASH_ACCESS_KEY="ваш-ключ-здесь"
```

### 3. Запустите скрипт загрузки

```bash
npm run fetch-images
```

Скрипт автоматически:
- ✅ Найдёт все квизы без изображений
- ✅ Определит категорию квиза по названию
- ✅ Загрузит релевантные изображения из Unsplash
- ✅ Сохранит их в `public/`
- ✅ Привяжет к ответам в базе данных

## 📊 Поддерживаемые категории

| Категория | Поисковые запросы |
|-----------|-------------------|
| Релокация компаний | moving truck, office relocation, data center, press conference |
| Anna's Archive | website shutdown, digital library, 404 error, legal document |
| Технические диаграммы | gpu chip, nvidia card, ai diagram, cloud infrastructure |
| Дата-центры | data center with flag, server room, modern datacenter |
| Индустрии | ecommerce, social media, gaming, cloud storage |
| Логотипы компаний | meta logo, shopify, tesla, bank building |

## 🔧 API лимиты

**Unsplash бесплатный тир:**
- 50 запросов в час
- 5000 запросов в месяц

**Скрипт учитывает лимиты:**
- 1 секунда задержка между запросами
- Пропускает уже загруженные изображения

## 📝 Attribution

Все изображения с Unsplash требуют attribution:

```html
Photo by [Photographer Name] on Unsplash
```

Ссылки на авторов выводятся в консоль после загрузки.

## 🎯 Пример использования

```bash
# Загрузить изображения для всех квизов
npm run fetch-images

# Результат:
# 📸 Загружаем изображения для: Spot the Impact
#    1. Поиск: "moving truck business"...
#    ✓ quiz_f3bab467_1.jpg (by John Doe)
#    2. Поиск: "office relocation"...
#    ✓ quiz_f3bab467_2.jpg (by Jane Smith)
#    ...
# ✅ Загрузка завершена!
```

## 🔍 Troubleshooting

**Ошибка: "UNSPLASH_ACCESS_KEY not configured"**
- Проверьте, что ключ добавлен в `.env`
- Перезапустите скрипт

**Ошибка: "Rate limit exceeded"**
- Подождите 1 час
- Или запустите скрипт позже

**Изображения не подходят?**
- Отредактируйте `QUIZ_IMAGE_QUERIES` в `scripts/fetch-unsplash-images.ts`
- Измените поисковые запросы под свои нужды

## 🎨 Альтернатива: Ручное добавление

Если хотите загрузить изображения вручную:

```bash
# 1. Положите изображения в public/
cp image1.jpg public/

# 2. Запустите базовый скрипт
npm run add-images
```
