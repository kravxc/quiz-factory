# Docker Deployment Guide

**Дата:** 18 декабря 2026  
**Статус:** ✅ Ready

---

## 🐳 Быстрый старт

### 1. Настройте переменные окружения

```bash
# Скопируйте example файл
cp .env.docker .env

# Отредактируйте .env и добавьте свои API ключи:
# - GROQ_API_KEY (обязательно)
# - UNSPLASH_ACCESS_KEY (рекомендуется)
```

### 2. Запустите проект

```bash
# Соберите и запустите контейнеры
docker-compose up -d

# Проверьте статус
docker-compose ps

# Просмотрите логи
docker-compose logs -f app
```

### 3. Откройте приложение

Приложение будет доступно на **http://localhost:3000**

---

## 📦 Что включено

**Сервисы:**
- `db` — PostgreSQL 16 (порт 5432)
- `app` — Next.js приложение (порт 3000)

**Volumes:**
- `postgres_data` — персистентное хранилище базы данных

---

## 🔧 Полезные команды

### Управление контейнерами

```bash
# Запустить
docker-compose up -d

# Остановить
docker-compose down

# Перезапустить
docker-compose restart

# Остановить и удалить volumes
docker-compose down -v
```

### Логи

```bash
# Все сервисы
docker-compose logs -f

# Только приложение
docker-compose logs -f app

# Только база данных
docker-compose logs -f db
```

### Доступ к контейнерам

```bash
# Shell в app контейнере
docker-compose exec app sh

# PostgreSQL CLI
docker-compose exec db psql -U postgres -d quiz_factory
```

### Prisma команды

```bash
# Применить миграции
docker-compose exec app npx prisma db push

# Prisma Studio
docker-compose exec app npx prisma studio

# Генерация Prisma Client
docker-compose exec app npx prisma generate
```

### Инициализация изображений

```bash
# Запустить скрипт инициализации
docker-compose exec app npx tsx scripts/init-image-guess.ts
```

---

## 🔄 Обновление приложения

### После изменения кода

```bash
# Пересоберите образ
docker-compose build app

# Перезапустите контейнер
docker-compose up -d app
```

### Полная пересборка

```bash
# Остановить и удалить контейнеры
docker-compose down

# Пересобрать без кеша
docker-compose build --no-cache

# Запустить заново
docker-compose up -d
```

---

## 🗄️ Работа с базой данных

### Backup

```bash
# Создать дамп базы данных
docker-compose exec db pg_dump -U postgres quiz_factory > backup.sql

# Или с архивацией
docker-compose exec db pg_dump -U postgres quiz_factory | gzip > backup.sql.gz
```

### Restore

```bash
# Восстановить из дампа
docker-compose exec -T db psql -U postgres quiz_factory < backup.sql

# Или из архива
gunzip -c backup.sql.gz | docker-compose exec -T db psql -U postgres quiz_factory
```

### Сброс базы данных

```bash
# Удалить данные (volumes останутся)
docker-compose exec db psql -U postgres -c "DROP DATABASE quiz_factory;"
docker-compose exec db psql -U postgres -c "CREATE DATABASE quiz_factory;"

# Применить схему заново
docker-compose exec app npx prisma db push
```

---

## 🔍 Troubleshooting

### Проблема: Контейнер app не запускается

**Проверьте:**
1. API ключи в `.env` файле
2. Логи: `docker-compose logs app`
3. База данных запущена: `docker-compose ps db`

**Решение:**
```bash
# Пересоздать контейнер
docker-compose up -d --force-recreate app
```

### Проблема: База данных недоступна

**Проверьте:**
```bash
# Healthcheck базы данных
docker-compose exec db pg_isready -U postgres

# Логи базы данных
docker-compose logs db
```

**Решение:**
```bash
# Перезапустить базу данных
docker-compose restart db

# Подождать запуска (healthcheck)
sleep 10
```

### Проблема: Порты заняты

**Ошибка:** `Bind for 0.0.0.0:3000 failed: port is already allocated`

**Решение:**
```bash
# Найти процесс на порту
lsof -i :3000

# Или изменить порт в docker-compose.yml
ports:
  - "3001:3000"  # Локальный:Контейнер
```

### Проблема: Не хватает места на диске

**Очистка неиспользуемых образов:**
```bash
# Удалить неиспользуемые образы
docker image prune -a

# Удалить неиспользуемые volumes
docker volume prune

# Полная очистка Docker
docker system prune -a --volumes
```

---

## 📊 Мониторинг

### Статистика контейнеров

```bash
# CPU, Memory, Network
docker stats

# Только quiz-factory
docker stats quiz-factory-app quiz-factory-db
```

### Размер образов

```bash
# Список образов
docker images | grep quiz-factory

# Размер конкретного образа
docker inspect quiz-factory-app | grep Size
```

---

## 🚀 Production деплой

### Рекомендации

1. **Используйте секреты:**
   ```bash
   # Docker secrets вместо .env
   docker secret create groq_api_key -
   docker secret create unsplash_key -
   ```

2. **Настройте reverse proxy:**
   - Nginx или Traefik перед приложением
   - SSL/TLS сертификаты (Let's Encrypt)

3. **Автоматические backups:**
   ```bash
   # Cron job для backup
   0 2 * * * docker-compose exec db pg_dump -U postgres quiz_factory | gzip > /backups/quiz-$(date +\%Y\%m\%d).sql.gz
   ```

4. **Мониторинг:**
   - Prometheus + Grafana
   - Или облачный мониторинг (Datadog, New Relic)

5. **Логирование:**
   ```yaml
   # В docker-compose.yml
   logging:
     driver: "json-file"
     options:
       max-size: "10m"
       max-file: "3"
   ```

---

## 🔐 Безопасность

**Чек-лист:**
- ✅ Не коммитить `.env` с реальными ключами
- ✅ Использовать сильные пароли для БД
- ✅ Ограничить доступ к портам (firewall)
- ✅ Регулярные обновления образов
- ✅ Сканирование уязвимостей: `docker scan quiz-factory-app`

---

## 📚 Дополнительные ресурсы

**Документация:**
- [Docker Documentation](https://docs.docker.com/)
- [Docker Compose](https://docs.docker.com/compose/)
- [Next.js Docker Deployment](https://nextjs.org/docs/deployment)

**Файлы проекта:**
- `Dockerfile` — образ приложения
- `docker-compose.yml` — оркестрация сервисов
- `.dockerignore` — исключения при сборке
- `.env.docker` — example конфигурация

---

**Последнее обновление:** 18 декабря 2026, 09:23 UTC  
**Статус:** ✅ Ready for Production
