# DB Architecture

PostgreSQL схема (планируется Prisma или Drizzle).

## Основные сущности

| Таблица | Описание |
|---------|----------|
| `accounts` | Аккаунты ЛК |
| `sites` | Сайты Tilda (multi-tenant) |
| `credentials` | Зашифрованные ключи Ozon / карт |
| `site_settings` | WidgetConfig JSON |
| `orders` | Заказы из webhook + статус Ozon |
| `webhook_logs` | Сырые payload + ответ |
| `telemetry_events` | Агрегаты для аналитики |
| `gateway_logs` | Structured debug logs |

## Redis

Кеш ПВЗ: `site:{id}:city:{name}:points`

Детали связей — будет дополнено в Фазе 1.
