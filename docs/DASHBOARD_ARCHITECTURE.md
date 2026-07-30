# Dashboard Architecture

Полный личный кабинет: мульти-магазин, credentials, настройки виджета, аналитика, логи.

## Модули

| Модуль | Описание |
|--------|----------|
| Sites | CRUD сайтов Tilda, `site_token` |
| Credentials | Ozon Client-Id/Api-Key, ключи карт |
| Settings | WidgetConfig, fallback mode |
| Orders | История заказов и статусы Ozon |
| Webhooks | Лог входящих POST от Tilda |
| Analytics | Воронка, error rate, telemetry |
| Logs | Debug-логи gateway |

Детали — [PROJECT_PLAN.md](./PROJECT_PLAN.md).
