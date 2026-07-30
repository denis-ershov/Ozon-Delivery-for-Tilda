# Error Handling

Коды ошибок, retry policy, offline fallback.

Полная таблица — [PROJECT_PLAN.md](./PROJECT_PLAN.md#error-architecture).

## Fallback режимы

| Режим | Поведение |
|-------|-----------|
| `block` | Блокировка оформления |
| `deferred` | Доставка после подтверждения |
| `fixed` | Фиксированная цена из ЛК |
| `manual` | Только город, без API |
