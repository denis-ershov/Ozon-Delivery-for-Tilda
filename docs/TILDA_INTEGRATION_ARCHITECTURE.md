# Tilda Integration Architecture

## Блоки

| Блок | Record | Назначение |
|------|--------|------------|
| ST100 | 706 | Корзина с формой заказа |
| T123 | — | Вставка HTML/JS виджета |

## JS API

- `tcart`, `tcart__updateDelivery()`
- `window.myAfterSendedFunction`
- `tildaform:aftersuccess`

## Webhook

`POST` на gateway после оформления заказа.

Ссылки: [api-reference/tilda/](./api-reference/tilda/), [PROJECT_PLAN.md](./PROJECT_PLAN.md#подключение-на-tilda-итоговый-flow).
