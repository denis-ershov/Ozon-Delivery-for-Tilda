# Отправления (Postings API)

Справочник методов API Ozon для работы с отправлениями: отмена отправлений, проверка статуса отмены, получение кодов обязательной маркировки («Честный ЗНАК»), упаковка и печать этикеток.

> 🔑 **Авторизация:**  
> Заголовки: `Client-Id` и `Api-Key`  
> Базовый URL: `https://api-seller.ozon.ru`

---

## Сводная таблица методов

| Метод | HTTP Endpoint | Назначение |
|---|---|---|
| `POST` | `/v1/posting/cancel` | Отменить отправление из заказа |
| `POST` | `/v1/posting/cancel/status` | Проверить статус отмены отправления |
| `POST` | `/v1/posting/marks` | Получить маркировки экземпляров товаров из отправления |
| `POST` | `/v3/posting/fbs/list` | Получить список отправлений FBS с фильтрами |
| `POST` | `/v4/posting/fbs/ship` | Сборка и упаковка отправления с передачей маркировок |
| `POST` | `/v2/posting/fbs/package-label` | Генерация PDF-этикеток со штрихкодами на посылку |

---

## 1. Отменить отправление из заказа (`/v1/posting/cancel`)

Позволяет отменить конкретное отправление из состава заказа (например, если одна из посылок не может быть укомплектована).

### Запрос
```http
POST /v1/posting/cancel HTTP/1.1
Host: api-seller.ozon.ru
Client-Id: 123456
Api-Key: secret_api_key
Content-Type: application/json

{
  "posting_number": "98127391823-0001",
  "cancel_reason_id": 352,
  "cancel_reason_message": "Товар отсутствует на складе"
}
```

### Параметры запроса
| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `posting_number` | `string` | Да | Идентификатор отправления (номер посылки) |
| `cancel_reason_id` | `number` | Да | Идентификатор причины отмены из справочника `/v1/cancel-reason/list` |
| `cancel_reason_message` | `string` | Нет | Дополнительный комментарий продавца |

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

## 2. Проверить статус отмены отправления (`/v1/posting/cancel/status`)

Возвращает результат асинхронного процесса отмены отправления.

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
    "status": "CANCELLED",
    "completed_at": "2026-08-25T15:58:45Z"
  }
}
```

---

## 3. Получить маркировки экземпляров из отправления (`/v1/posting/marks`)

Возвращает список кодов маркировки («Честный ЗНАК»), привязанных к товарам в отправлении.

### Запрос
```http
POST /v1/posting/marks HTTP/1.1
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
    "items": [
      {
        "product_id": 102938475,
        "sku": 102938475,
        "name": "Футболка белая хлопковая",
        "marks": [
          {
            "mark": "0104600439931256215xyz91FFD492",
            "type": "MANDATORY_MARK_TYPE_DEFAULT"
          }
        ]
      }
    ]
  }
}
```

---

## 4. Сборка и упаковка отправления (`/v4/posting/fbs/ship`)

### Запрос
```http
POST /v4/posting/fbs/ship HTTP/1.1
Host: api-seller.ozon.ru
Client-Id: 123456
Api-Key: secret_api_key
Content-Type: application/json

{
  "packages": [
    {
      "products": [
        {
          "product_id": 102938475,
          "quantity": 2
        }
      ]
    }
  ],
  "posting_number": "98127391823-0001"
}
```

### Ответ
```json
{
  "result": [
    "98127391823-0001"
  ]
}
```

---

## 5. Генерация маркировочной этикетки (`/v2/posting/fbs/package-label`)

### Запрос
```http
POST /v2/posting/fbs/package-label HTTP/1.1
Host: api-seller.ozon.ru
Client-Id: 123456
Api-Key: secret_api_key
Content-Type: application/json

{
  "posting_number": [
    "98127391823-0001"
  ]
}
```

### Ответ
```json
{
  "result": {
    "file_url": "https://api-seller.ozon.ru/v2/posting/fbs/package-label/download?file=lbl_981273.pdf"
  }
}
```
