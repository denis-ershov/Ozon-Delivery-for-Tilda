# Tilda Webhook

Настройка: Сайт → Настройки → Формы → Webhook.

## Протокол

- Метод: `POST`
- Формат: `application/x-www-form-urlencoded` или JSON
- Таймаут: 5 сек, до 3 попыток
- Ответ: `ok`

## Поля

`tranid` (Lead ID), `formid`, поля формы, опционально товары массивом.

Пример payload: `tilda/webhook-payload-example.json`.

Gateway endpoint: `POST /webhook/tilda/:siteId`
