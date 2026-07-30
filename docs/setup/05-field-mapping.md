# 05 — Маппинг полей Tilda ↔ Ozon

| Поле Tilda (скрытое) | Ozon / виджет |
|----------------------|---------------|
| `ozon_pvz_id` | `map_point_id` |
| `ozon_delivery_price` | цена из checkout |
| `ozon_delivery_address` | адрес ПВЗ |
| Phone | `client_phone` для `/v1/delivery/check` |

Товары корзины → `sku` / `offer_id` + `quantity` в checkout.

Детали — [PROJECT_PLAN.md](../PROJECT_PLAN.md).
