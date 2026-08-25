# Причины отмены (Cancel Reasons & Cancellation API)

Раздел API для получения справочников причин отмены по заказам и отправлениям, проверки возможности отмены и выполнения отмены со стороны продавца или покупателя.

> 🔑 **Авторизация:**  
> Заголовки: `Client-Id` и `Api-Key`  
> Базовый URL: `https://api-seller.ozon.ru`

---

## Сводная таблица методов

| Метод | HTTP Endpoint | Назначение |
|---|---|---|
| `POST` | `/v1/cancel-reason/list` | Получить общий список причин отмены отправлений |
| `POST` | `/v1/cancel-reason/list-by-order` | Получить список причин отмены для конкретного заказа |
| `POST` | `/v1/cancel-reason/list-by-posting` | Получить список причин отмены для конкретного отправления |
| `POST` | `/v1/order/cancel/check` | Проверить возможность отмены заказа перед отправкой запроса |
| `POST` | `/v1/order/cancel` | Отменить заказ целиком |
| `POST` | `/v1/order/cancel/status` | Получить статус процесса отмены заказа |
| `POST` | `/v1/posting/cancel` | Отменить конкретное отправление из состава заказа |
| `POST` | `/v1/posting/cancel/status` | Проверить статус отмены отправления |

---

## 1. Причины отмены отправлений (`/v1/cancel-reason/list`)

Возвращает полный справочник причин отмены отправлений с идентификаторами (`cancel_reason_id`) и типами инициаторов.

### Запрос
```http
POST /v1/cancel-reason/list HTTP/1.1
Host: api-seller.ozon.ru
Client-Id: 123456
Api-Key: secret_api_key
Content-Type: application/json

{}
```

### Ответ
```json
{
  "result": [
    {
      "id": 352,
      "title": "Товара нет в наличии",
      "type_id": 1,
      "description": "Продавец не может отгрузить товар из-за отсутствия на складе"
    },
    {
      "id": 400,
      "title": "Покупатель попросил об отмене",
      "type_id": 2,
      "description": "Инициатива покупателя (не влияет на рейтинг отмен)"
    },
    {
      "id": 401,
      "title": "Брак товара при сборке",
      "type_id": 1,
      "description": "Товар поврежден или не соответствует качеству"
    },
    {
      "id": 402,
      "title": "Не успеваю собрать заказ вовремя",
      "type_id": 1,
      "description": "Нарушение сроков комплектации"
    },
    {
      "id": 403,
      "title": "Логистические ограничения службы доставки",
      "type_id": 3,
      "description": "Служба доставки не может принять посылку данного габарита"
    }
  ]
}
```

---

## 2. Причины отмены заказа (`/v1/cancel-reason/list-by-order`)

Возвращает причины отмены, доступные для применения к конкретному заказу в зависимости от его текущего статуса и состава.

### Запрос
```http
POST /v1/cancel-reason/list-by-order HTTP/1.1
Host: api-seller.ozon.ru
Client-Id: 123456
Api-Key: secret_api_key
Content-Type: application/json

{
  "order_id": 98127391823
}
```

### Ответ
```json
{
  "result": {
    "order_id": 98127391823,
    "reasons": [
      {
        "id": 400,
        "title": "Покупатель попросил об отмене"
      },
      {
        "id": 352,
        "title": "Товара нет в наличии"
      }
    ]
  }
}
```

---

## 3. Причины отмены отправления (`/v1/cancel-reason/list-by-posting`)

Возвращает список причин отмены для конкретного отправления (`posting_number`).

### Запрос
```http
POST /v1/cancel-reason/list-by-posting HTTP/1.1
Host: api-seller.ozon.ru
Client-Id: 123456
Api-Key: secret_api_key
Content-Type: application/json

{
  "posting_number": "98127391823-0001"
}
```

### Ответ
```json
{
  "result": {
    "posting_number": "98127391823-0001",
    "reasons": [
      {
        "id": 352,
        "title": "Товара нет в наличии"
      },
      {
        "id": 401,
        "title": "Брак товара при сборке"
      },
      {
        "id": 400,
        "title": "Покупатель попросил об отмене"
      }
    ]
  }
}
```

---

## 4. Проверить возможность отмены заказа (`/v1/order/cancel/check`)

Позволяет заранее проверить, можно ли отменить заказ (например, не передан ли он уже курьеру или водителю магистрали).

### Запрос
```http
POST /v1/order/cancel/check HTTP/1.1
Host: api-seller.ozon.ru
Client-Id: 123456
Api-Key: secret_api_key
Content-Type: application/json

{
  "order_id": 98127391823
}
```

### Ответ
```json
{
  "result": {
    "can_cancel": true,
    "order_id": 98127391823,
    "current_status": "awaiting_packaging",
    "reason": ""
  }
}
```

---

## 5. Отменить заказ (`/v1/order/cancel`)

Выполняет отмену заказа. Запускается асинхронный процесс отмены всех связанных отправлений.

### Запрос
```http
POST /v1/order/cancel HTTP/1.1
Host: api-seller.ozon.ru
Client-Id: 123456
Api-Key: secret_api_key
Content-Type: application/json

{
  "order_id": 98127391823,
  "cancel_reason_id": 352,
  "cancel_reason_message": "Отсутствует на основном складе"
}
```

### Ответ
```json
{
  "result": {
    "operation_id": "op_cancel_819283749",
    "order_id": 98127391823,
    "status": "PROCESSING"
  }
}
```

---

## 6. Получить статус отмены заказа (`/v1/order/cancel/status`)

### Запрос
```http
POST /v1/order/cancel/status HTTP/1.1
Host: api-seller.ozon.ru
Client-Id: 123456
Api-Key: secret_api_key
Content-Type: application/json

{
  "operation_id": "op_cancel_819283749"
}
```

### Ответ
```json
{
  "result": {
    "operation_id": "op_cancel_819283749",
    "order_id": 98127391823,
    "status": "CANCELLED",
    "completed_at": "2026-08-25T15:58:00Z"
  }
}
```

---

## 7. Отменить отправление из заказа (`/v1/posting/cancel`)

Используется для отмены отдельного отправления в многоместном заказе.

### Запрос
```http
POST /v1/posting/cancel HTTP/1.1
Host: api-seller.ozon.ru
Client-Id: 123456
Api-Key: secret_api_key
Content-Type: application/json

{
  "posting_number": "98127391823-0001",
  "cancel_reason_id": 400,
  "cancel_reason_message": "По просьбе клиента"
}
```

### Ответ
```json
{
  "result": {
    "operation_id": "op_post_cancel_771829",
    "posting_number": "98127391823-0001",
    "status": "PROCESSING"
  }
}
```

---

## 8. Проверить статус отмены отправления (`/v1/posting/cancel/status`)

### Запрос
```http
POST /v1/posting/cancel/status HTTP/1.1
Host: api-seller.ozon.ru
Client-Id: 123456
Api-Key: secret_api_key
Content-Type: application/json

{
  "operation_id": "op_post_cancel_771829"
}
```

### Ответ
```json
{
  "result": {
    "operation_id": "op_post_cancel_771829",
    "posting_number": "98127391823-0001",
    "status": "CANCELLED"
  }
}
```
