# Ozon Delivery for Tilda

SDK-first монорепо для интеграции **Ozon Доставки** (Ozon Seller API, тег OzonLogistics) с интернет-магазинами на **Tilda**.

## Компоненты

| Путь | Описание |
|------|----------|
| `apps/gateway` | Мини-сервис-посредник: прокси Ozon API, webhook Tilda, multi-tenant |
| `apps/dashboard` | Личный кабинет: ключи, настройки, аналитика, логи |
| `packages/core` | State machine, event bus, cache, logger |
| `packages/sdk` | Интерфейс `DeliveryProvider` |
| `packages/providers/ozon` | Адаптер OzonLogistics v1 |
| `packages/adapters/tilda` | Интеграция с ST100, tcart, скрытые поля |
| `packages/ui` | UI Kit: ПВЗ, карта, bottom sheet |
| `packages/widget` | IIFE-бандл для блока T123 |

## Документация

- [План проекта](docs/PROJECT_PLAN.md) — архитектура, фазы, оценка в часах
- [Changelog](docs/CHANGELOG.md)
- [Архитектура доставки](docs/DELIVERY_ARCHITECTURE.md)

## Быстрый старт (после установки зависимостей)

```bash
pnpm install
docker compose up -d
cp .env.example .env
pnpm dev
```

## Стек

- Node.js 20+, TypeScript, pnpm workspaces, Turbo
- Gateway: Fastify, PostgreSQL, Redis
- Dashboard: Next.js
- Widget: Vite (IIFE)

## Официальные ссылки

- [Ozon Seller API — OzonLogistics](https://docs.ozon.ru/api/seller/#tag/OzonLogistics)
- [Tilda — варианты доставки](https://help-ru.tilda.cc/online-store/shipping)
- [Tilda — Webhook](https://help.tilda.cc/forms/webhook)
