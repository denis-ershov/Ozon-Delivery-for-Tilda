# Заказы (Orders API)

Справочник методов API Ozon для создания заказов, отмены, проверки возможности отмены, отслеживания статусов и финансовых расчетов.

> 🔑 **Авторизация:**  
> Заголовки: `Client-Id` и `Api-Key` (или OAuth Bearer для модуля Ozon Доставки)  
> Базовый URL: `https://api-seller.ozon.ru`

---

## Сводная таблица методов

| Метод | HTTP Endpoint | Назначение |
|---|---|---|
| `POST` | `/v2/order/create` | Создать заказ в системе Ozon Доставки |
| `POST` | `/v1/order/cancel/check` | Проверить возможность отмены заказа |
| `POST` | `/v1/order/cancel` | Отменить заказ целиком |
| `POST` | `/v1/order/cancel/status` | Получить статус процесса отмены заказа |
| `POST` | `/v2/posting/fbo/list` | Получить список заказов по схеме FBO (со склада Ozon) |
| `POST` | `/v3/finance/transaction/list` | Получить список финансовых начислений и комиссий по заказам |

---

## 1. Создать заказ (`/v2/order/create`)

Создает и резервирует отправление в системе Ozon на основе рассчитанной ранее сессии checkout (`session_id`).

### Запрос
```http
POST /v2/order/create HTTP/1.1
Host: api-seller.ozon.ru
Client-Id: 123456
Api-Key: secret_api_key
Content-Type: application/json

{
  "checkout_session_id": "chk_98fa87b612ca49",
  "seller_order_id": "tilda_order_981273",
  "recipient": {
    "name": "Иван Петров",
    "phone": "+79991234567",
    "email": "ivan.petrov@example.com"
  },
  "delivery": {
    "point_id": 100234,
    "type": "PICKUP_POINT"
  },
  "items": [
    {
      "name": "Футболка белая хлопковая",
      "sku": 102938475,
      "quantity": 2,
      "price": "1490.00"
    }
  ]
}
```

### Параметры запроса
| Поле | Тип | Описание |
|---|---|---|
| `checkout_session_id` | `string` | ID сессии, полученный из `/v2/delivery/checkout` |
| `seller_order_id` | `string` | Внутренний номер заказа в магазине Tilda (`tranid` / `lead_id`) |
| `recipient` | `object` | Контактные данные получателя (ФИО, телефон, email) |
| `delivery` | `object` | Параметры доставки (ID точки `point_id` и тип `type`) |
| `items` | `array` | Массив товарных позиций заказа |

### Ответ
```json
{
  "result": {
    "ozon_order_id": "98127391823",
    "posting_number": "98127391823-0001",
    "status": "CREATED_IN_OZON",
    "delivery_price": "299.00",
    "created_at": "2026-08-25T15:58:00Z"
  }
}
```

---

## 2. Проверить возможность отмены заказа (`/v1/order/cancel/check`)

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

## 3. Отменить заказ (`/v1/order/cancel`)

### Запрос
```http
POST /v1/order/cancel HTTP/1.1
Host: api-seller.ozon.ru
Client-Id: 123456
Api-Key: secret_api_key
Content-Type: application/json

{
  "order_id": 98127391823,
  "cancel_reason_id": 400,
  "cancel_reason_message": "Покупатель отменил заказ через сайт"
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

## 4. Получить статус отмены заказа (`/v1/order/cancel/status`)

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
    "completed_at": "2026-08-25T15:58:30Z"
  }
}
```
