# Ozon Delivery for Tilda

SDK-first монорепозиторий для интеграции **Ozon Доставки** (Ozon Seller API, тег OzonLogistics) с интернет-магазинами на **Tilda**.

## Архитектура и компоненты

| Путь | Описание |
|------|----------|
| `apps/gateway` | Мини-сервис-посредник: прокси Ozon API, webhook Tilda, multi-tenant (Fastify, PostgreSQL, Redis) |
| `apps/dashboard` | Личный кабинет продавца: ключи, настройки, трекинг заказов, аналитика, логи webhook (Next.js 14+) |
| `packages/core` | State machine, event bus, cache, logger, telemetry |
| `packages/sdk` | Интерфейс `DeliveryProvider`, GatewayClient |
| `packages/providers/ozon` | Адаптер OzonLogistics v1 с retry/backoff |
| `packages/adapters/tilda` | Интеграция с ST100, tcart, скрытые поля |
| `packages/ui` | UI Kit: ПВЗ, карта Яндекс, mobile bottom sheet |
| `packages/widget` | Автономный IIFE-бандл для блока T123 |

## Запуск локальной разработки одной командой

```bash
# Установка зависимостей (один раз)
pnpm install

# Запуск всего стека одной командой (Docker Postgres/Redis + Gateway + Dashboard + Widget)
pnpm dev
```

После выполнения команды `pnpm dev`:
- 🗄️ **PostgreSQL & Redis** автоматически поднимаются в Docker-контейнерах в фоне
- 🚀 **Gateway API** запускается на `http://localhost:3001`
- 🖥️ **Личный Кабинет Продавца (Dashboard)** доступен на `http://localhost:3000`
- 📦 **Widget** собирается и отслеживает изменения через Vite

## Полезные команды

```bash
# Остановка Docker сервисов
pnpm services:down

# Синхронизация схемы PostgreSQL через Drizzle
pnpm db:push

# Полная сборка всех пакетов и приложений
pnpm build

# Проверка типов TypeScript
pnpm typecheck
```

## Документация

- [План проекта](docs/PROJECT_PLAN.md)
- [Архитектура Личного Кабинета Продавца](docs/DASHBOARD_ARCHITECTURE.md)
- [Архитектура Gateway](docs/GATEWAY_ARCHITECTURE.md)
- [Схема Базы Данных](docs/DB_ARCHITECTURE.md)
- [Changelog](docs/CHANGELOG.md)
