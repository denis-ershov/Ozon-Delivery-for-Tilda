# OzonLogistics — ключевые методы

Источник: [Ozon Seller API — OzonLogistics](https://docs.ozon.ru/api/seller/#tag/OzonLogistics)

| Метод | Endpoint | Назначение |
|-------|----------|------------|
| POST | `/v1/seller/ozon-logistics/info` | Статус подключения Ozon Доставки |
| POST | `/v1/delivery/check` | Доступность доставки по телефону |
| POST | `/v1/delivery/point/list` | Список ПВЗ |
| POST | `/v1/delivery/point/info` | Детали ПВЗ |
| POST | `/v1/delivery/map` | Точки на карте |
| POST | `/v2/delivery/checkout` | Расчёт checkout |
| POST | `/v1/delivery` | Сплиты доставки |
| POST | `/v2/order/create` | Создание заказа |

Flow: `checkout` → выбор ПВЗ/курьера → `order/create`.

Добавьте детальные описания полей в `_incoming/` или `endpoints/`.
