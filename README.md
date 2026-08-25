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

## 🚀 Запуск локальной разработки одной командой (БЕЗ Докера)

Если у вас установлен локальный PostgreSQL (параметры подключения берутся из `.env`), либо вы хотите запустить все приложения и сборщики в режиме живой разработки:

```bash
# Запуск всего стека БЕЗ Докера одной командой (Gateway + Dashboard + Widget)
pnpm dev
```

В этом режиме:
- 🚀 **Gateway API** запускается на `http://localhost:3001` (с in-memory fallback для Redis)
- 🖥️ **Личный Кабинет Продавца (Dashboard)** запускается на `http://localhost:3000`
- 📦 **Widget** запускается в Vite watch-режиме с мгновенной пересборкой IIFE-бандла

---

## 🐳 Запуск с Docker (если нужен встроенный Postgres и Redis)

```bash
# Запуск контейнеров Postgres/Redis + всех сервисов одной командой
pnpm dev:docker

# Остановка Docker контейнеров
pnpm services:down
```

---

## 🛠️ Полезные команды

```bash
# Запуск тестов Vitest (все 16 тестов)
pnpm test

# Синхронизация схемы PostgreSQL через Drizzle
pnpm db:push

# Полная production-сборка всех модулей и приложений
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
