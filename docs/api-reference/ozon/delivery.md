# Доставка (Delivery API)

Справочник методов API Ozon Доставки для проверки доступности, отображения карты ПВЗ, расчета стоимости и получения детальной информации о пунктах выдачи.

> 🔑 **Авторизация:**  
> Методы раздела работают через OAuth 2.0 Bearer-токен (в приложении Ozon Доставки) либо через пару заголовков `Client-Id` и `Api-Key` продавца.  
> Базовый URL: `https://api-seller.ozon.ru`

---

## Сводная таблица методов

| Метод | HTTP Endpoint | Назначение |
|---|---|---|
| `POST` | `/v1/delivery/check` | Проверить доступность доставки для покупателя |
| `POST` | `/v2/delivery/checkout` | Получить доступные варианты доставки и рассчитать стоимость |
| `POST` | `/v1/delivery/map` | Отрисовать точки на карте (кластеризация по координатам/полигону) |
| `POST` | `/v1/delivery/point/info` | Получить подробную информацию о конкретной точке самовывоза |
| `POST` | `/v1/delivery/point/list` | Получить список точек самовывоза с фильтрами |

---

## 1. Проверить доступность доставки для покупателя (`/v1/delivery/check`)

Проверяет, доступна ли доставка Ozon покупателю по указанному номеру телефона (наличие привязанного профиля Ozon и региональные ограничения).

### Запрос
```http
POST /v1/delivery/check HTTP/1.1
Host: api-seller.ozon.ru
Client-Id: 123456
Api-Key: secret_api_key
Content-Type: application/json

{
  "phone": "+79991234567"
}
```

### Параметры запроса
| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `phone` | `string` | Да | Номер телефона покупателя в международном формате (например, `+79991234567`) |

### Ответ
```json
{
  "result": {
    "available": true,
    "user_status": "REGISTERED",
    "delivery_types": [
      "PICKUP_POINT",
      "POSTAMAT",
      "COURIER"
    ],
    "message": ""
  }
}
```

---

## 2. Получить доступные варианты доставки (`/v2/delivery/checkout`)

Рассчитывает точную стоимость, сроки доставки и возвращает уникальный `session_id` сессии checkout, необходимый для последующего создания заказа.

### Запрос
```http
POST /v2/delivery/checkout HTTP/1.1
Host: api-seller.ozon.ru
Client-Id: 123456
Api-Key: secret_api_key
Content-Type: application/json

{
  "phone": "+79991234567",
  "city": "Москва",
  "map_point_id": 100234,
  "delivery_type": "PICKUP_POINT",
  "items": [
    {
      "name": "Футболка белая хлопковая",
      "sku": 102938475,
      "quantity": 2,
      "price": "1490.00",
      "weight_g": 350,
      "dimensions_mm": {
        "length": 250,
        "width": 180,
        "height": 40
      }
    }
  ]
}
```

### Параметры запроса
| Поле | Тип | Обязательное | Описание |
|---|---|---|---|
| `phone` | `string` | Да | Телефон получателя |
| `city` | `string` | Да | Название города доставки |
| `map_point_id` | `number \| string` | Нет | Идентификатор выбранного ПВЗ / постамата |
| `delivery_type` | `string` | Нет | Тип доставки: `PICKUP_POINT`, `POSTAMAT`, `COURIER` |
| `items` | `array` | Да | Массив товаров в заказе с габаритами, весом и ценой |

### Ответ
```json
{
  "result": {
    "session_id": "chk_98fa87b612ca49",
    "delivery_price": "299.00",
    "currency": "RUB",
    "delivery_schema": "OZON_LOGISTICS",
    "min_delivery_days": 1,
    "max_delivery_days": 2,
    "estimated_delivery_date": "2026-08-27T18:00:00Z",
    "expires_at": "2026-08-25T16:45:00Z",
    "available_variants": [
      {
        "type": "PICKUP_POINT",
        "price": "299.00",
        "delivery_days": 1
      },
      {
        "type": "COURIER",
        "price": "499.00",
        "delivery_days": 2
      }
    ]
  }
}
```

---

## 3. Отрисовать точки на карте (`/v1/delivery/map`)

Возвращает список точек для отображения на интерактивной карте в рамках видимой гео-области (bounding box) с кластеризацией.

### Запрос
```http
POST /v1/delivery/map HTTP/1.1
Host: api-seller.ozon.ru
Client-Id: 123456
Api-Key: secret_api_key
Content-Type: application/json

{
  "top_left": {
    "latitude": 55.792,
    "longitude": 37.521
  },
  "bottom_right": {
    "latitude": 55.711,
    "longitude": 37.698
  },
  "zoom": 13,
  "filter": {
    "has_fitting_room": true,
    "is_postamat": false
  }
}
```

### Ответ
```json
{
  "result": {
    "clusters": [],
    "points": [
      {
        "id": "100234",
        "latitude": 55.7522,
        "longitude": 37.5925,
        "type": "PICKUP_POINT",
        "name": "ПВЗ Ozon на Новом Арбате",
        "has_fitting_room": true
      },
      {
        "id": "100235",
        "latitude": 55.7589,
        "longitude": 37.6144,
        "type": "POSTAMAT",
        "name": "Постамат Ozon Box ТЦ Охотный Ряд",
        "has_fitting_room": false
      }
    ]
  }
}
```

---

## 4. Получить информацию о точке самовывоза (`/v1/delivery/point/info`)

Возвращает детальную карточку выбранного ПВЗ: точный адрес, инструкции как пройти, график работы по дням недели, ограничения по весу и габаритам, фотографии входа.

### Запрос
```http
POST /v1/delivery/point/info HTTP/1.1
Host: api-seller.ozon.ru
Client-Id: 123456
Api-Key: secret_api_key
Content-Type: application/json

{
  "point_id": 100234
}
```

### Ответ
```json
{
  "result": {
    "id": 100234,
    "name": "ПВЗ Ozon на Новом Арбате",
    "address": "г. Москва, ул. Новый Арбат, д. 15, стр. 1",
    "how_to_get": "Вход с торца здания рядом с вывеской Аптека, 1 этаж",
    "phones": ["+78002346006"],
    "schedule": {
      "monday": "09:00 - 21:00",
      "tuesday": "09:00 - 21:00",
      "wednesday": "09:00 - 21:00",
      "thursday": "09:00 - 21:00",
      "friday": "09:00 - 21:00",
      "saturday": "10:00 - 20:00",
      "sunday": "10:00 - 20:00"
    },
    "type": "PICKUP_POINT",
    "has_fitting_room": true,
    "has_cash_payment": false,
    "has_card_payment": true,
    "max_dimensions": {
      "weight_kg": 25.0,
      "length_cm": 150,
      "width_cm": 80,
      "height_cm": 80
    },
    "photos": [
      "https://cdn1.ozone.ru/pvz/photo1_100234.jpg",
      "https://cdn1.ozone.ru/pvz/photo2_100234.jpg"
    ]
  }
}
```

---

## 5. Получить список точек самовывоза (`/v1/delivery/point/list`)

Возвращает постраничный список всех доступных ПВЗ и постаматов в выбранном городе.

### Запрос
```http
POST /v1/delivery/point/list HTTP/1.1
Host: api-seller.ozon.ru
Client-Id: 123456
Api-Key: secret_api_key
Content-Type: application/json

{
  "city": "Санкт-Петербург",
  "filter": {
    "has_fitting_room": true
  },
  "limit": 100,
  "offset": 0
}
```

### Ответ
```json
{
  "result": {
    "points": [
      {
        "id": "200145",
        "name": "ПВЗ Ozon Невский проспект",
        "address": "г. Санкт-Петербург, Невский пр-т, д. 28",
        "coordinates": {
          "latitude": 59.9358,
          "longitude": 30.3259
        },
        "working_hours": "09:00 - 21:00",
        "type": "PICKUP_POINT",
        "has_fitting_room": true
      }
    ],
    "total": 312,
    "has_next": true
  }
}
```
