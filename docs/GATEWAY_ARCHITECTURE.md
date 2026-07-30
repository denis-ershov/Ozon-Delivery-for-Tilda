# Gateway Architecture

Мини-сервис-посредник между Tilda и Ozon Seller API.

## API

- Публичный API виджета (`site_token`)
- Webhook Tilda (`POST /webhook/tilda/:siteId`)
- Admin API для dashboard (JWT)

Полный список endpoint'ов — [PROJECT_PLAN.md](./PROJECT_PLAN.md#gateway--роль-и-контракт).

## Стек

Fastify, PostgreSQL, Redis. Секреты Ozon и карт — encrypted at rest.

## Документы

- [DB_ARCHITECTURE.md](./DB_ARCHITECTURE.md)
- [ERROR_HANDLING.md](./ERROR_HANDLING.md)
