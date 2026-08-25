# Ozon API Reference

Полный справочник методов официального Ozon Seller API и сервиса Ozon Доставки.

---

## Разделы документации

### 1. [Причины отмены (`cancellation.md`)](cancellation.md)
- `POST /v1/cancel-reason/list` — Причины отмены отправлений
- `POST /v1/cancel-reason/list-by-order` — Причины отмены заказа
- `POST /v1/cancel-reason/list-by-posting` — Причины отмены отправления
- `POST /v1/order/cancel/check` — Проверить возможность отмены заказа
- `POST /v1/order/cancel` — Отменить заказ
- `POST /v1/order/cancel/status` — Получить статус отмены заказа
- `POST /v1/posting/cancel` — Отменить отправление из заказа
- `POST /v1/posting/cancel/status` — Проверить статус отмены отправления

### 2. [Доставка (`delivery.md`)](delivery.md)
- `POST /v1/delivery/check` — Проверить доступность доставки для покупателя
- `POST /v2/delivery/checkout` — Получить доступные варианты доставки и расчет
- `POST /v1/delivery/map` — Отрисовать точки на карте (bounding box)
- `POST /v1/delivery/point/info` — Получить информацию о точке самовывоза
- `POST /v1/delivery/point/list` — Получить список точек самовывоза

### 3. [Заказы (`orders.md`)](orders.md)
- `POST /v2/order/create` — Создать заказ в системе Ozon
- `POST /v1/order/cancel/check` — Проверить возможность отмены заказа
- `POST /v1/order/cancel` — Отменить заказ
- `POST /v1/order/cancel/status` — Получить статус отмены заказа
- `POST /v2/posting/fbo/list` — Список заказов FBO
- `POST /v3/finance/transaction/list` — Финансовые начисления и комиссии

### 4. [Отправления (`postings.md`)](postings.md)
- `POST /v1/posting/cancel` — Отменить отправление из заказа
- `POST /v1/posting/cancel/status` — Проверить статус отмены отправления
- `POST /v1/posting/marks` — Получить маркировки экземпляров из отправления («Честный ЗНАК»)
- `POST /v3/posting/fbs/list` — Список отправлений FBS
- `POST /v4/posting/fbs/ship` — Сборка и упаковка отправления
- `POST /v2/posting/fbs/package-label` — Генерация этикеток со штрихкодами
