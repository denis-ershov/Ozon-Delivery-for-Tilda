# Архитектура доставки

Общая схема системы: виджет на Tilda → gateway → Ozon Seller API (OzonLogistics).

Полное описание архитектуры, слоёв SDK, gateway, state machine и фаз разработки — в [PROJECT_PLAN.md](./PROJECT_PLAN.md).

## Компоненты

| Компонент | Путь | Зона ответственности |
|-----------|------|----------------------|
| Widget | `packages/widget` | Сборка для T123 |
| UI | `packages/ui` | Карта, ПВЗ, mobile bottom sheet |
| Tilda Adapter | `packages/adapters/tilda` | ST100, tcart, скрытые поля |
| SDK | `packages/sdk` | DeliveryProvider |
| Core | `packages/core` | FSM, events, cache |
| Gateway | `apps/gateway` | Прокси, webhook, секреты |
| Dashboard | `apps/dashboard` | Личный кабинет |

## Поток данных

1. Виджет загружает конфиг с gateway (`GET /v1/config`)
2. Изменение корзины → state machine → пересчёт checkout
3. Выбор ПВЗ → скрытые поля ST100 + `tcart__updateDelivery()`
4. Оформление в Tilda → webhook → gateway → `POST /v2/order/create`

Детали: [PROJECT_PLAN.md](./PROJECT_PLAN.md).
