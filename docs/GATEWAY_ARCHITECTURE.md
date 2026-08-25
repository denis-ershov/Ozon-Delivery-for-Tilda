# Gateway Architecture

Высокопроизводительный микросервис-посредник на базе **Node.js (Fastify)**, **PostgreSQL (Drizzle ORM)** и **Redis**.

## 1. Назначение и функции

1. **Безопасность (Security by Design):** Хранение и шифрование `Client-Id` и `Api-Key` Ozon (AES-256-GCM envelope encryption). Ключи никогда не передаются в браузер покупателя.
2. **Публичный API для виджета:** Обслуживание запросов виджета по публичному `site_token`.
3. **Прием и валидация Webhook Tilda:** Защита от дубликатов по `tranid` (идемпотентность), сохранение аудита логов, регистрация отправлений в Ozon.
4. **Admin API:** Обслуживание Личного Кабинета Продавца (Dashboard) с JWT авторизацией.

## 2. Спецификация API

### Public API (для виджета Tilda)

| Метод | Маршрут | Описание |
|---|---|---|
| `GET` | `/v1/config` | Публичная конфигурация виджета (тема, дефолтный город, правила расчета) |
| `POST` | `/v1/delivery/check` | Проверка доступности Ozon Доставки по номеру телефона покупателя |
| `POST` | `/v1/delivery/points` | Получение списка ПВЗ по городу (с кешированием в Redis на 24 часа) |
| `POST` | `/v1/delivery/checkout` | Расчет стоимости доставки с учетом наценки и порога бесплатной доставки |
| `POST` | `/v1/telemetry` | Прием анонимных событий воронки |

### Webhook API (от Tilda)

| Метод | Маршрут | Описание |
|---|---|---|
| `POST` | `/webhook/tilda/:siteId` | Прием формы заказа &rarr; запись в `webhook_logs` &rarr; `order/create` в Ozon &rarr; запись в `orders` |

### Admin API (для Dashboard, JWT Bearer)

| Метод | Маршрут | Описание |
|---|---|---|
| `POST` | `/admin/auth/register` | Регистрация нового продавца |
| `POST` | `/admin/auth/login` | Вход и получение JWT токена |
| `GET` | `/admin/sites` | Список подключенных магазинов |
| `POST` | `/admin/sites` | Добавление нового магазина |
| `GET/PUT` | `/admin/sites/:siteId/settings` | Получение и обновление настроек виджета |
| `POST` | `/admin/sites/:siteId/credentials` | Сохранение и валидация ключей Ozon через тестовый запрос |
| `GET` | `/admin/orders` | Список заказов с фильтрацией, пагинацией и поиском |
| `GET` | `/admin/orders/:orderId` | Детали заказа и таймлайн Ozon |
| `POST` | `/admin/orders/:orderId/sync` | Принудительная синхронизация статуса с Ozon API |
| `GET` | `/admin/webhooks` | Журнал входящих вебхуков |
| `POST` | `/admin/webhooks/:logId/retry` | Повторная обработка вебхука |
| `GET` | `/admin/analytics` | Метрики воронки и выручки |
